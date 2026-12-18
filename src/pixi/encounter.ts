import { attributes, clamp, derive, dodging, melee, resolve, shots, swept, sweptBlade } from './rules.ts'
import type { Attack, Blade, Box, GuardItem, Owner, Point, Shot, Stats } from './rules.ts'

export const trainingDefaults = {
  player: { ...attributes }, dummy: { ...attributes },
  hp: null as number | null, physical: null as number | null, magical: null as number | null,
  position: 110, interval: 2400, warning: 700, mode: 'passive' as 'passive' | Shot,
}
export type Training = typeof trainingDefaults
export function dummyStats(config: Training) {
  const stats = derive(config.dummy)
  return { ...stats, maxHealth: config.hp ?? stats.maxHealth,
    physicalDefense: config.physical ?? stats.physicalDefense,
    magicalDefense: config.magical ?? stats.magicalDefense }
}
export type Fighter = Point & { facing: number, rollMs: number, guard: GuardItem, height: number }
export type Projectile = Attack & Point & { kind: Shot, vx: number, lifetime: number }
export type Feedback = { id: number, target: Owner, message: string }
export const initialVitals = (config: Training) => ({
  health: derive(config.player).maxHealth, mana: derive(config.player).maxMana,
  dummyHealth: dummyStats(config).maxHealth,
})
export function body(p: Fighter): Box {
  return { x: p.x - 12, y: p.y - p.height, w: 24, h: p.height }
}
export function targetBox(x: number): Box {
  return { x: x - 17, y: -87, w: 34, h: 87 }
}

export class Encounter {
  config: Training
  stats: Stats
  target: Stats
  vitals: ReturnType<typeof initialVitals>
  shots: Projectile[] = []
  blade: Blade | null = null
  private strike?: Attack
  private sequence = 0
  private fired = false
  private attack = 0
  private clock = 0
  private rng: () => number
  private notify: (result: Feedback) => void
  private previous?: Point
  dummyX = 0
  aim = -1
  warning = 0

  constructor(config: Training, notify: (result: Feedback) => void, rng = Math.random) {
    this.config = config
    this.stats = derive(config.player)
    this.target = dummyStats(config)
    this.vitals = initialVitals(config)
    this.notify = notify
    this.rng = rng
  }

  configure(config: Training) {
    if (config.mode !== this.config.mode || config.interval !== this.config.interval ||
        config.warning !== this.config.warning || config.position !== this.config.position) {
      this.clock = this.warning = 0
    }
    this.config = config
    this.stats = derive(config.player)
    this.target = dummyStats(config)
    this.vitals.health = clamp(this.vitals.health, 0, this.stats.maxHealth)
    this.vitals.mana = clamp(this.vitals.mana, 0, this.stats.maxMana)
    this.vitals.dummyHealth = clamp(this.vitals.dummyHealth, 0, this.target.maxHealth)
  }

  reset() {
    this.vitals = initialVitals(this.config)
    this.shots.length = 0
    this.clock = this.warning = 0
    this.previous = undefined
    this.stop()
  }

  resetDummy() {
    this.vitals.dummyHealth = this.target.maxHealth
    this.clock = this.warning = 0
    this.shots.length = 0
  }

  begin() {
    this.stop()
    this.fired = false
    this.attack = ++this.sequence
    return this.attack
  }

  stop() {
    this.strike = undefined
    this.blade = null
    this.attack = 0
  }

  canCast(kind: Shot) {
    if (shots[kind].cost <= this.vitals.mana) return true
    this.notify({ target: 'player', id: this.attack, message: 'LOW MANA' })
    return false
  }

  release(kind: Shot, origin: Point, facing: number) {
    if (!this.attack || this.fired || !this.vitals.health) return
    this.fired = true
    if (!this.canCast(kind)) return
    this.vitals.mana -= shots[kind].cost
    this.spawn(kind, origin, facing, 'player', this.attack)
  }

  private spawn(kind: Shot, origin: Point, facing: number, owner: Owner, id: number) {
    const stats = owner === 'player' ? this.stats : this.target
    const { speed, cost, base } = shots[kind]
    this.shots.push({ ...origin, kind, id, owner, hit: new Set(), lifetime: 5, vx: facing * speed,
      type: cost ? 'magical' : 'physical', accuracy: cost ? undefined : stats.rangedAccuracy,
      raw: base + (cost ? stats.magicalDamageBonus : stats.rangedDamageBonus) })
  }

  openWindow(motion: keyof typeof melee) {
    if (!this.attack || this.strike || !this.vitals.health) return
    this.strike = { id: this.attack, hit: new Set(), owner: 'player', type: 'physical',
      raw: melee[motion] + this.stats.meleeDamageBonus }
  }

  closeWindow() {
    this.blade = null
    this.strike = undefined
  }

  swing(next: Blade) {
    if (!this.strike || !this.vitals.health) return
    if (sweptBlade(this.blade ?? next, next, targetBox(this.dummyX))) this.contact(this.strike, 'dummy')
    this.blade = next
  }

  private contact(attack: Attack, target: Owner, player?: Fighter) {
    const key = target === 'player' ? 'health' : 'dummyHealth'
    if (!this.vitals[key]) return
    const stats = player ? this.stats : this.target
    const front = player && 'vx' in attack && Number(attack.vx) * player.facing < 0
    const hit = resolve(attack, target, stats, !!player && dodging(player.rollMs, stats),
      player?.guard ?? 'none', !!front, this.rng)
    if (!hit) return
    this.vitals[key] = Math.max(0, this.vitals[key] - hit.damage)
    const message = hit.result + (hit.damage ? ' −' + hit.damage : '') + (!this.vitals[key] ? ' · KO' : '')
    this.notify({ target, id: attack.id, message })
    if (!this.vitals[key]) {
      this.warning = 0
      if (player) this.stop()
    }
  }

  step(ms: number, player: Fighter, halfWidth: number, top: number) {
    const cfg = this.config
    this.dummyX = clamp(cfg.position, 25 - halfWidth, halfWidth - 25)
    const box = body(player)
    const dt = ms / 1000
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const p = this.shots[i]
      const next = { x: p.x + p.vx * Math.min(dt, p.lifetime), y: p.y }
      const incoming = p.owner === 'dummy'
      const bounds = incoming ? box : targetBox(this.dummyX)
      // Relative displacement includes movement of the player during this step.
      const start = incoming && this.previous
        ? { x: p.x + player.x - this.previous.x, y: p.y + player.y - this.previous.y } : p
      const hit = swept(start, next, bounds, shots[p.kind].radius)
      if (hit) this.contact(p, incoming ? 'player' : 'dummy', incoming ? player : undefined)
      p.x = next.x
      p.lifetime -= dt
      if (hit || p.lifetime <= 0 || Math.abs(p.x) > halfWidth || p.y < top || p.y > 0) this.shots.splice(i, 1)
    }
    this.previous = { x: player.x, y: player.y }
    if (!this.vitals.dummyHealth || !this.vitals.health || cfg.mode === 'passive') return
    this.clock += ms
    const warning = Math.min(cfg.warning, cfg.interval)
    if (this.clock >= cfg.interval - warning) {
      if (!this.warning) this.aim = player.x < this.dummyX ? -1 : 1
      this.warning = Math.max(1, cfg.interval - this.clock)
    }
    if (this.clock >= cfg.interval) {
      this.spawn(cfg.mode, { x: this.dummyX, y: -43 }, this.aim, 'dummy', ++this.sequence)
      this.clock %= cfg.interval
      this.warning = 0
    }
  }
}

