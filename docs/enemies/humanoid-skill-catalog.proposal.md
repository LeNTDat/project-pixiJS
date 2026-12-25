> **Decision 2026-12-25:** User approved this proposal's IDs, mechanics and timing as the Phase 2B.2 artwork baseline. Earlier draft/proposed labels below preserve the origin of these values. This is a design baseline, not evidence of implemented or verified gameplay; the 36 skills remain unregistered and the Core is not integrated.

# Humanoid Class Skill Catalog — Proposal

Version: 0.1 | Status: User-approved Phase 2B.2 artwork baseline | Approval: 2026-12-25
Scope: 12 enemy Humanoid Classes, 36 Class Skills | Target: Phase 2B.2 preparation

## Source verification
`docs/enemies/enemy-class.md:3,13-30` describes an approved class direction but labels the 36 names “Proposed Class Skills”; it does not approve a detailed catalog.
Names and class associations below come from that table. Equipment constraints are in `docs/enemies/enemy-equipment.md:5-25`.
They describe class-level compatibility, not per-skill permissions.
`src/pixi/enemySkillCore.ts:1-38` is an independent prototype, not a registered catalog or gameplay integration.
It has ID, class, weapon, target, cost, cooldown, cast and range fields, but no release, impact, area or recovery markers.
Caller-owned resolution and cost/cooldown policies are provisional. No complete approved catalog was found in inspected sources.
This is not proof that none exists elsewhere. The art README is based on proposed names and lacks confirmed IDs and timings.

## Conventions
All per-skill IDs, mechanisms, ranges, timing and equipment subsets below are proposals, not approved gameplay.
Values are provisional logical pixels and milliseconds. Cost, cooldown, damage, status magnitude and unlisted effect durations remain TBD.
Class compatibility and two-hand restrictions still apply. A shield skill requires a compatible shield; it never creates one.
Times are from skill start: C=cast, R=release/activation, I=impact, A=active window, Rec=recovery, T=caster animation.
Projectile impact/active window depend on travel and collision; the caster recovers from release, not from impact.
Support has I=- and A=effect window (see refinements below). Telegraph lasts from start to R; it is not a gameplay event.
Timing profiles below are PROPOSED, not extracted from animation or an approved gameplay source.

| Profile | C / R / I | A | Rec / T |
|---|---|---|---|
| F | 250 / 250 / 250 | 250–350 | 250 / 600 |
| M | 400 / 400 / 400 | 400–500 | 300 / 800 |
| H | 600 / 600 / 600 | 600–700 | 400 / 1100 |
| W | 350 / 350 / 350,500,650 | 350–700 | 300 / 1000 |
| P | 400 / 400 / collision (variable) | flight (see below) | 300 / 700 |
| S | 350 / 350 / - | effect window (see below) | 250 / 600 |
| D | 300 / 300 / contact (variable) | motion 300-600 | 300 / 900 |

## Proposed equipment mapping
Main-hand lists follow `enemy-equipment.md:7-20`; off-hand is subject to compatibility and two-hand rules.
“Shield required” is a proposed skill prerequisite; empty compatible off-hand is allowed unless stated otherwise.
| Class | Main hand | Off-hand |
|---|---|---|
| Warrior | Sword, Axe, Mace, Hammer | Shield compatible |
| Defender | Sword, Mace, Hammer | Shield or Big Shield required |
| Berserker | Great Sword, Great Axe, Great Hammer | None |
| Knight | Sword, Great Sword | Shield compatible with Sword |
| Spearman | Spear, Polearm | Compatible off-hand |
| Rogue | Dagger, Shuriken | Compatible off-hand |
| Assassin | Dagger, Dual Dagger | Compatible off-hand |
| Brawler | Fist, Cestus | None |
| Archer | Bow | Arrow Quiver compatible |
| Marksman | Crossbow | Bolt Quiver compatible |
| Mage | Wand, Staff 1H, Staff 2H | Orb or Spellbook when compatible |
| Shaman | Wand, Staff 1H, Staff 2H | Orb or Spellbook when compatible |

## Proposed skill specifications
Name/class source: `enemy-class.md:19-30`. All rows are Proposed; IDs are placeholders, not existing runtime IDs.
Each skill uses its class equipment above unless an additional prerequisite is shown. Hits are maximum per target.
Range/area are proposed logical pixels; radius or length is specified. Telegraph is the pre-release pose.
D without a hit has I=—; P resolves impact on collision. Multi-shot projectile count is separate from hits per target.
| ID and source name | Type; proposed mechanism | Target; range / area | Telegraph | Hits / profile |
|---|---|---|---|---|
| warrior.power_strike — Power Strike | Melee: heavy strike | Enemy; 48 / frontal arc r48 | Raise weapon | 1 / M |
| warrior.shield_bash — Shield Bash | Melee: bash; shield required | Enemy; 32 / frontal arc r32 | Draw shield back | 1 / F |
| warrior.battle_cry — Battle Cry | Support: buff allies | Self/allies; 96 / circle r96 | Raise weapon and shout | 0 / S |
| defender.taunt — Taunt | Utility: attract enemies | Enemies; 96 / circle r96 | Brace and call | 0 / S |
| defender.shield_wall — Shield Wall | Defensive: guard; shield required | Self; 0 / self | Plant shield | 0 / S |
| defender.protective_stance — Protective Stance | Defensive: protect allies | Self/allies; 64 / circle r64 | Brace stance | 0 / S |
| berserker.rage — Rage | Support: self damage buff | Self; 0 / self | Hunch and roar | 0 / S |
| berserker.whirlwind — Whirlwind | Melee: three rotating strikes | Enemies; 56 / circle r56 | Twist weapon back | 3 / W |
| berserker.earth_splitter — Earth Splitter | Melee: ground shock | Direction; 96 / line length 96 | Raise weapon overhead | 1 / H |
| knight.heavy_cleave — Heavy Cleave | Melee: sweeping strike | Enemies; 64 / frontal arc r64 | Lift weapon | 1 / H |
| knight.charge — Charge | Utility/melee: rush into target | Direction; 120 / path length 120 | Lean forward | 1 / D |
| knight.execution — Execution | Melee: finishing strike | Enemy; 40 / single target | High wind-up | 1 / H |
| spearman.piercing_thrust — Piercing Thrust | Melee: straight thrust | Enemy; 80 / narrow line 80 | Pull spear back | 1 / M |
| spearman.sweeping_strike — Sweeping Strike | Melee: wide sweep | Enemies; 72 / frontal arc r72 | Rotate spear across body | 1 / H |
| spearman.impale — Impale | Melee: committed thrust | Enemy; 80 / single target | Draw spear back and brace | 1 / H |
| rogue.quick_stab — Quick Stab | Melee: fast jab | Enemy; 32 / single target | Brief dagger pullback | 1 / F |
| rogue.throwing_blade — Throwing Blade | Projectile: throw blade | Enemy; 144 / narrow path | Raise throwing arm | 1 / P |
| rogue.retreat — Retreat | Utility: move away | Self/direction; 80 / path length 80 | Crouch backward | 0 / D |
| assassin.stealth — Stealth | Utility: conceal self | Self; 0 / self | Lower stance and fade | 0 / S |
| assassin.backstab — Backstab | Melee: rear-position strike | Enemy; 32 / single target | Pull dagger back | 1 / F |
| assassin.shadow_strike — Shadow Strike | Utility/melee: dash and strike | Enemy; 96 / path length 96 | Crouch into dash | 1 / D |
| brawler.rapid_punch — Rapid Punch | Melee: three fast punches | Enemy; 32 / single target | Raise fists | 3 / W |
| brawler.uppercut — Uppercut | Melee: upward punch | Enemy; 32 / single target | Lower fist and lean | 1 / M |
| brawler.crushing_blow — Crushing Blow | Melee: heavy punch | Enemy; 40 / single target | Pull fist far back | 1 / H |
| archer.multi_shot — Multi Shot | Projectile: three arrows in a fan | Direction; 192 / fan | Draw bow wide | 1 / P |
| archer.piercing_arrow — Piercing Arrow | Projectile: passes through up to three targets | Direction; 192 / narrow path | Draw bow and aim | 1 / P |
| archer.quick_escape — Quick Escape | Utility: move away | Self/direction; 96 / path length 96 | Crouch backward | 0 / D |
| marksman.power_shot — Power Shot | Projectile: charged bolt | Enemy; 224 / narrow path | Aim and brace crossbow | 1 / P |
| marksman.rapid_reload — Rapid Reload | Utility: hasten reload | Self; 0 / self | Reach for bolt | 0 / S |
| marksman.explosive_bolt — Explosive Bolt | Projectile: bolt bursts on collision | Direction; 192 / impact circle r32 | Aim with glowing bolt | 1 / P |
| mage.elemental_bolt — Elemental Bolt | Projectile: elemental bolt | Enemy; 176 / narrow path | Gather light at focus | 1 / P |
| mage.arcane_barrier — Arcane Barrier | Defensive: protect self | Self; 0 / self | Raise casting focus | 0 / S |
| mage.elemental_burst — Elemental Burst | Area: elemental blast | Ground; 160 / circle r48 | Mark ground and raise focus | 1 / H |
| shaman.healing — Healing | Support: heal | Self/ally; 128 / single target | Raise focus toward ally | 0 / S |
| shaman.empower — Empower | Support: buff ally | Self/ally; 128 / single target | Raise focus toward ally | 0 / S |
| shaman.curse — Curse | Debuff: hinder enemy | Enemy; 128 / single target | Point focus at target | 0 / S |

## Proposed geometry and timing refinements
These are proposals, not source-derived values. Front arcs span 120 degrees; narrow lines and paths are 16 px wide; the Multi Shot fan spans 30 degrees. A single-target area means one eligible target.
Profile W impacts at 350, 500 and 650 ms, each with a 50 ms hit window. This applies to Whirlwind and Rapid Punch; each target may be hit once per marker.
For P, propose straight flight at 480 logical px/s. At collision distance d, impact = 400 + 1000*d/480 ms; flight is active from release to collision or maximum range. Caster recovery is independent of flight.
Multi Shot releases three arrows together at 400 ms, with at most one hit per target per use. Piercing Arrow stops after three distinct targets or maximum range. Explosive Bolt deals one area hit on collision, with a 50 ms impact window and no separate direct hit.
D motion runs from 300 to 600 ms. Charge and Shadow Strike impact on first eligible contact in that interval; if there is no contact, no impact. Retreat and Quick Escape have no hit. Invulnerability is not specified.
For S, activation is at 350 ms. Proposed effect windows: Battle Cry, Rage, Empower and Curse 350-3350 ms; Taunt, Shield Wall, Protective Stance, Stealth and Arcane Barrier 350-2350 ms.
Healing and Rapid Reload are instantaneous at 350 ms. These windows are separate from the 600 ms caster animation. Magnitudes and interruption/early-end rules remain TBD.

## Gaps and decisions for review
- No approval record or complete 36-skill ID, weapon, mechanism and timing catalog was found in the inspected sources. This is not proof that none exists elsewhere.
- The artwork brief assumes a completed Skill System Core. The inspected enemySkillCore.ts is a standalone prototype without registered skills or runtime integration, and does not encode release, impact, active area or recovery. Its timing/cost policies are provisional.
- The AI Pursuit & Search prompt also uses the label 2B.1 but describes different work; it is not evidence of an integrated Skill Core. The earlier ChatGPT draft used names differing from enemy-class.md; this proposal retains the local 36 names.
- Review the proposed IDs, equipment subsets and shield prerequisites, mechanisms, shapes, hit counts and timing profiles. Damage, costs, cooldowns, AI conditions, status magnitude, element selection, interruption and reload rules remain TBD.
- C:/Users/ALPACA/Desktop/project-art/Pixel_art_agent/assets/enemies/skills/README.md, source note: the art is based on proposed names and lacks confirmed IDs and gameplay timing; it is not approval evidence.

## Audit criteria after approval
- Map all 36 approved IDs to animation and VFX assets; classify each as compliant, needs revision, missing or blocked with evidence.
- Check class/weapon/off-hand compatibility, hand and equipment anchors, species silhouettes and readability at game scale.
- Compare telegraph, release, impact, active window, recovery and hit count to approved timing; separate projectile flight, multi-hit markers and persistent support effects.
- Record asset path, tags, frames and duration as evidence. Visual frames do not trigger gameplay events; do not alter gameplay during artwork audit.

Preparation only; full artwork audit and changes are deferred until the user reviews and approves a catalog.