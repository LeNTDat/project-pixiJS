// Provisional enemy-only skill controller. No definitions or gameplay effects are registered here.
// Times are absolute monotonic milliseconds. Starting spends resources and starts cooldown.
// Cancel does not refund. The caller advances casts and handles gameplay and visuals.
// These policies are provisional; artwork timing is not combat timing.

export type SkillResources = { mp: number; stamina: number };
export type SkillContext = {
  classId: string;
  rank: string;
  weapon: string;
  tier: number;
  distance: number;
  targetKind: "self" | "enemy" | "ally";
  targetValid: boolean;
  ready: boolean;
  resources: SkillResources;
};
export type SkillDefinition = {
  id: string;
  classes: readonly string[];
  ranks: readonly string[];
  weapons: readonly string[];
  target: "self" | "enemy" | "ally";
  animationRef?: string;
  damageType?: string;
  statusEffects?: readonly string[];
  mpCost: number;
  staminaCost: number;
  cooldownMs: number;
  castMs: number;
  minRange: number;
  maxRange: number;
  score: (c: SkillContext) => number;
  condition?: (c: SkillContext) => boolean;
};
export type SkillCast = {
  readonly id: string;
  readonly startedAt: number;
  readonly finishAt: number;
};
const nonnegative = (n: number) => Number.isFinite(n) && n >= 0;
const allows = (values: readonly string[], value: string) =>
  values.length === 0 || values.includes(value);
const validate = (d: SkillDefinition) => {
  if (
    !d.id.trim() ||
    ![
      d.mpCost,
      d.staminaCost,
      d.cooldownMs,
      d.castMs,
      d.minRange,
      d.maxRange,
    ].every(nonnegative) ||
    d.minRange > d.maxRange
  )
    throw Error("Invalid skill definition");
};
// Prototype policy: costs and cooldown start on cast; cancellation does not refund.
// The caller owns target validation, completion effects and any runtime integration.
export class EnemySkillController {
  private readonly definitions = new Map<string, SkillDefinition>();
  private readonly cooldowns = new Map<string, number>();
  private active: SkillCast | undefined;
  constructor(definitions: readonly SkillDefinition[]) {
    for (const d of definitions) {
      validate(d);
      if (this.definitions.has(d.id))
        throw Error("Duplicate skill ID: " + d.id);
      this.definitions.set(d.id, d);
    }
  }
  get casting(): SkillCast | undefined {
    return this.active;
  }
  cooldownRemaining(id: string, now: number): number {
    return nonnegative(now)
      ? Math.max(0, (this.cooldowns.get(id) ?? 0) - now)
      : Infinity;
  }
  canStart(id: string, c: SkillContext, now: number): boolean {
    const d = this.definitions.get(id);
    return (
      !!d &&
      !this.active &&
      c.ready &&
      c.targetValid &&
      nonnegative(now) &&
      Number.isFinite(now + d.castMs) &&
      Number.isFinite(now + d.cooldownMs) &&
      c.targetKind === d.target &&
      this.cooldownRemaining(id, now) === 0 &&
      nonnegative(c.distance) &&
      c.distance >= d.minRange &&
      c.distance <= d.maxRange &&
      allows(d.classes, c.classId) &&
      allows(d.ranks, c.rank) &&
      allows(d.weapons, c.weapon) &&
      nonnegative(c.resources.mp) &&
      nonnegative(c.resources.stamina) &&
      c.resources.mp >= d.mpCost &&
      c.resources.stamina >= d.staminaCost &&
      (!d.condition || d.condition(c))
    );
  }
  select(c: SkillContext, now: number): SkillDefinition | undefined {
    let best: SkillDefinition | undefined;
    let bestScore = -Infinity;
    for (const d of this.definitions.values()) {
      if (!this.canStart(d.id, c, now)) continue;
      const score = d.score(c);
      if (Number.isFinite(score) && (!best || score > bestScore)) {
        best = d;
        bestScore = score;
      }
    }
    return best;
  }
  start(id: string, c: SkillContext, now: number): SkillCast | undefined {
    const d = this.definitions.get(id);
    if (!d || !this.canStart(id, c, now)) return;
    c.resources.mp -= d.mpCost;
    c.resources.stamina -= d.staminaCost;
    this.cooldowns.set(id, now + d.cooldownMs);
    this.active = { id, startedAt: now, finishAt: now + d.castMs };
    return this.active;
  }
  advance(now: number): SkillCast | undefined {
    if (!nonnegative(now) || !this.active || now < this.active.finishAt) return;
    const done = this.active;
    this.active = undefined;
    return done;
  }
  cancel(): SkillCast | undefined {
    const cast = this.active;
    this.active = undefined;
    return cast;
  }
}
