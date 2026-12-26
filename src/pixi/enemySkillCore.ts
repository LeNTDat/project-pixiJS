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

  private readonly cooldowns:Map<string,number>;
  private active: SkillCast | undefined;
  constructor(definitions: readonly SkillDefinition[], cooldowns = new Map<string, number>()) {
    this.cooldowns=cooldowns;
    for (const d of definitions) {
      validate(d);
      if (this.definitions.has(d.id))
        throw Error("Duplicate skill ID: " + d.id);
      this.definitions.set(d.id, d);
    }
  }
  owns(id: string): boolean {
    return this.definitions.has(id);
  }
  get casting(): SkillCast | undefined {
    return this.active;
  }
  cooldownRemaining(id: string, now: number): number {
    return nonnegative(now)
      ? Math.max(0, (this.cooldowns.get(id) ?? 0) - now)
      : Infinity;
  }
  resetCooldowns() {
    if (!this.active) this.cooldowns.clear();
  }
  rejection(id: string, c: SkillContext, now: number, test?: { ignoreCooldown?: boolean, ignoreResources?: boolean, mpCost?:number }): string | undefined {
    const d = this.definitions.get(id);
    if (!d || !allows(d.classes, c.classId) || !allows(d.ranks, c.rank) || !allows(d.weapons, c.weapon))
      return "Incompatible class, loadout, or animation";
    if (this.active || !c.ready) return "Existing action committed";
    if (!c.targetValid || c.targetKind !== d.target) return "Invalid target";
    if (!nonnegative(now) || !Number.isFinite(now + d.castMs) || !Number.isFinite(now + d.cooldownMs))
      return "Invalid combat time";
    if (!nonnegative(c.distance) || c.distance < d.minRange || c.distance > d.maxRange) return "Target out of range";
    if (!test?.ignoreCooldown && this.cooldownRemaining(id, now) > 0) return "Skill on cooldown";
    if (!test?.ignoreResources && (!nonnegative(c.resources.mp) || c.resources.mp < (test?.mpCost??d.mpCost))) return "Insufficient Mana";
    if (!test?.ignoreResources && (!nonnegative(c.resources.stamina) || c.resources.stamina < d.staminaCost)) return "Insufficient Stamina";
    if (d.condition && !d.condition(c)) return "Skill prerequisite not satisfied";
  }
  canStart(id: string, c: SkillContext, now: number): boolean {
    return !this.rejection(id, c, now);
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
  start(id: string, c: SkillContext, now: number, test?: { ignoreCooldown?: boolean, ignoreResources?: boolean, mpCost?:number }): SkillCast | undefined {
    const d = this.definitions.get(id);
    if (!d || this.rejection(id, c, now, test)) return;
    if (!test?.ignoreResources) {
      c.resources.mp -= test?.mpCost??d.mpCost;
      c.resources.stamina -= d.staminaCost;
    }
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
