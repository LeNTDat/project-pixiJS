# Enemy Skills

[Wiki index](README.md)

Humanoid timings are milliseconds from cast start. Both Goblin and Orc share the catalog. Impact values are configured windows, not guaranteed hit counts. Recovery below is the remaining clip after the final window or release; it is derived, not a separate balance field. Hit geometry, range and readable cue are registry values. Other AI gates are compatible gear, resources, cooldown, legal state, target and no invalid interruption. Damage generally multiplies Enemy raw damage before mitigation. A utility multiplier of zero does not deal direct damage.

### Warrior

| ID / name | Species | Requirement | Damage/scale | Range px / tell | MP / Stamina | Cooldown | Release / total | Telegraph | Impact windows / count | Recovery | Condition / behavior | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `warrior.power_strike` Power Strike | Goblin / Orc | melee_1h | ×1.3 physical at skill baseline | 48 · frontal arc r48 · Raise weapon | 0 / 14 | 5000 | 400 / 800 | 0–400 | 400–500 / 1 | 300 | enemy; standard gates | Implemented |
| `warrior.shield_bash` Shield Bash | Goblin / Orc | hammer + Shield or Big Shield | ×0.65 physical at skill baseline | 32 · frontal arc r32 · Draw shield back | 0 / 12 | 6000 | 250 / 600 | 0–250 | 250–350 / 1 | 250 | enemy; standard gates | Implemented |
| `warrior.battle_cry` Battle Cry | Goblin / Orc | axe | Utility | 96 · circle r96 · Raise weapon and shout | 8 / 6 | 12000 | 350 / 600 | 0–350 | — / 0 | 250 | self; standard gates | Implemented |

### Defender

| ID / name | Species | Requirement | Damage/scale | Range px / tell | MP / Stamina | Cooldown | Release / total | Telegraph | Impact windows / count | Recovery | Condition / behavior | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `defender.taunt` Taunt | Goblin / Orc | mace | Utility | 96 · circle r96 · Brace and call | 6 / 6 | 10000 | 350 / 600 | 0–350 | — / 0 | 250 | Requires valid hostile AI target; current encounter rejects it | Deferred runtime gate |
| `defender.shield_wall` Shield Wall | Goblin / Orc | mace + Shield or Big Shield | Utility | 0 · self · Plant shield | 0 / 10 | 10000 | 350 / 600 | 0–350 | — / 0 | 250 | Requires shield and activates defensive stance | Implemented |
| `defender.protective_stance` Protective Stance | Goblin / Orc | melee_1h | Utility | 64 · circle r64 · Brace stance | 8 / 8 | 12000 | 350 / 600 | 0–350 | — / 0 | 250 | Self/protected ally; avoid duplicate local support casts | Implemented |

### Archer

| ID / name | Species | Requirement | Damage/scale | Range px / tell | MP / Stamina | Cooldown | Release / total | Telegraph | Impact windows / count | Recovery | Condition / behavior | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `archer.multi_shot` Multi Shot | Goblin / Orc | bow | ×0.85 physical at skill baseline | 192 · fan · Draw bow wide | 0 / 14 | 8000 | 400 / 700 | 0–400 | — / 0 | 300 | enemy; standard gates | Implemented |
| `archer.piercing_arrow` Piercing Arrow | Goblin / Orc | bow | ×1.1 physical at skill baseline | 192 · narrow path · Draw bow and aim | 0 / 12 | 7000 | 400 / 700 | 0–400 | — / 0 | 300 | enemy; standard gates | Implemented |
| `archer.quick_escape` Quick Escape | Goblin / Orc | bow | Utility | 96 · path length 96 · Crouch backward | 0 / 16 | 9000 | 300 / 900 | 0–300 | — / 0 | 600 | Enemy within 40 px at activation | Implemented |

### Berserker

| ID / name | Species | Requirement | Damage/scale | Range px / tell | MP / Stamina | Cooldown | Release / total | Telegraph | Impact windows / count | Recovery | Condition / behavior | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `berserker.rage` Rage | Goblin / Orc | great_axe | Utility | 0 · self · Hunch and roar | 0 / 10 | 12000 | 350 / 600 | 0–350 | — / 0 | 250 | self; standard gates | Implemented |
| `berserker.whirlwind` Whirlwind | Goblin / Orc | great_axe | ×0.45 physical at skill baseline | 56 · circle r56 · Twist weapon back | 0 / 24 | 9000 | 350 / 1000 | 0–350 | 350–400, 500–550, 650–700 / 3 | 300 | enemy; standard gates | Implemented |
| `berserker.earth_splitter` Earth Splitter | Goblin / Orc | great_hammer | ×1.35 physical at skill baseline | 96 · line length 96 · Raise weapon overhead | 0 / 24 | 10000 | 600 / 1100 | 0–600 | 600–700 / 1 | 400 | enemy; standard gates | Implemented |

### Knight

| ID / name | Species | Requirement | Damage/scale | Range px / tell | MP / Stamina | Cooldown | Release / total | Telegraph | Impact windows / count | Recovery | Condition / behavior | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `knight.heavy_cleave` Heavy Cleave | Goblin / Orc | melee_2h | ×1.25 physical at skill baseline | 64 · frontal arc r64 · Lift weapon | 0 / 20 | 7000 | 600 / 1100 | 0–600 | 600–700 / 1 | 400 | enemy; standard gates | Implemented |
| `knight.charge` Charge | Goblin / Orc | melee_1h | ×1.05 physical at skill baseline | 120 · path length 120 · Lean forward | 0 / 20 | 9000 | 300 / 900 | 0–300 | — / 0 | 600 | enemy; standard gates | Implemented |
| `knight.execution` Execution | Goblin / Orc | melee_2h | ×1.15 physical at skill baseline | 40 · single target · High wind-up | 0 / 22 | 12000 | 600 / 1100 | 0–600 | 600–700 / 1 | 400 | enemy; standard gates | Implemented |

### Spearman

| ID / name | Species | Requirement | Damage/scale | Range px / tell | MP / Stamina | Cooldown | Release / total | Telegraph | Impact windows / count | Recovery | Condition / behavior | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `spearman.piercing_thrust` Piercing Thrust | Goblin / Orc | spear | ×1.15 physical at skill baseline | 80 · narrow line 80 · Pull spear back | 0 / 12 | 5000 | 400 / 800 | 0–400 | 400–500 / 1 | 300 | enemy; standard gates | Implemented |
| `spearman.sweeping_strike` Sweeping Strike | Goblin / Orc | polearm | ×1.1 physical at skill baseline | 72 · frontal arc r72 · Rotate spear across body | 0 / 17 | 7000 | 600 / 1100 | 0–600 | 600–700 / 1 | 400 | enemy; standard gates | Implemented |
| `spearman.impale` Impale | Goblin / Orc | spear | ×1.35 physical at skill baseline | 80 · single target · Draw spear back and brace | 0 / 19 | 8000 | 600 / 1100 | 0–600 | 600–700 / 1 | 400 | enemy; standard gates | Implemented |

### Rogue

| ID / name | Species | Requirement | Damage/scale | Range px / tell | MP / Stamina | Cooldown | Release / total | Telegraph | Impact windows / count | Recovery | Condition / behavior | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `rogue.quick_stab` Quick Stab | Goblin / Orc | dagger | ×1 physical at skill baseline | 32 · single target · Brief dagger pullback | 0 / 8 | 4000 | 250 / 600 | 0–250 | 250–350 / 1 | 250 | enemy; standard gates | Implemented |
| `rogue.throwing_blade` Throwing Blade | Goblin / Orc | shuriken | ×1 physical at skill baseline | 144 · narrow path · Raise throwing arm | 0 / 8 | 5000 | 400 / 700 | 0–400 | — / 0 | 300 | enemy; standard gates | Implemented |
| `rogue.retreat` Retreat | Goblin / Orc | dagger | Utility | 80 · path length 80 · Crouch backward | 0 / 14 | 8000 | 300 / 900 | 0–300 | — / 0 | 600 | Enemy within 40 px at activation | Implemented |

### Assassin

| ID / name | Species | Requirement | Damage/scale | Range px / tell | MP / Stamina | Cooldown | Release / total | Telegraph | Impact windows / count | Recovery | Condition / behavior | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `assassin.stealth` Stealth | Goblin / Orc | dagger | Utility | 0 · self · Lower stance and fade | 8 / 6 | 12000 | 350 / 600 | 0–350 | — / 0 | 250 | self; standard gates | Implemented |
| `assassin.backstab` Backstab | Goblin / Orc | dagger | ×1.45 physical at skill baseline | 32 · single target · Pull dagger back | 0 / 10 | 6000 | 250 / 600 | 0–250 | 250–350 / 1 | 250 | Target faces away | Implemented |
| `assassin.shadow_strike` Shadow Strike | Goblin / Orc | dual_dagger | ×1.2 physical at skill baseline | 96 · path length 96 · Crouch into dash | 0 / 18 | 9000 | 300 / 900 | 0–300 | — / 0 | 600 | enemy; standard gates | Implemented |

### Brawler

| ID / name | Species | Requirement | Damage/scale | Range px / tell | MP / Stamina | Cooldown | Release / total | Telegraph | Impact windows / count | Recovery | Condition / behavior | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `brawler.rapid_punch` Rapid Punch | Goblin / Orc | cestus | ×0.4 physical at skill baseline | 32 · single target · Raise fists | 0 / 16 | 7000 | 350 / 1000 | 0–350 | 350–400, 500–550, 650–700 / 3 | 300 | enemy; standard gates | Implemented |
| `brawler.uppercut` Uppercut | Goblin / Orc | cestus | ×1.15 physical at skill baseline | 32 · single target · Lower fist and lean | 0 / 12 | 6000 | 400 / 800 | 0–400 | 400–500 / 1 | 300 | enemy; standard gates | Implemented |
| `brawler.crushing_blow` Crushing Blow | Goblin / Orc | cestus | ×1.4 physical at skill baseline | 40 · single target · Pull fist far back | 0 / 20 | 8000 | 600 / 1100 | 0–600 | 600–700 / 1 | 400 | enemy; standard gates | Implemented |

### Marksman

| ID / name | Species | Requirement | Damage/scale | Range px / tell | MP / Stamina | Cooldown | Release / total | Telegraph | Impact windows / count | Recovery | Condition / behavior | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `marksman.power_shot` Power Shot | Goblin / Orc | crossbow | ×1.35 physical at skill baseline | 224 · narrow path · Aim and brace crossbow | 0 / 10 | 7000 | 400 / 700 | 0–400 | — / 0 | 300 | enemy; standard gates | Implemented |
| `marksman.rapid_reload` Rapid Reload | Goblin / Orc | crossbow | Utility | 0 · self · Reach for bolt | 0 / 4 | 9000 | 350 / 600 | 0–350 | — / 0 | 250 | Reload must remain at release | Implemented |
| `marksman.explosive_bolt` Explosive Bolt | Goblin / Orc | crossbow | ×1.1 physical at skill baseline | 192 · impact circle r32 · Aim with glowing bolt | 0 / 14 | 10000 | 400 / 700 | 0–400 | — / 0 | 300 | enemy; standard gates | Implemented |

### Mage

| ID / name | Species | Requirement | Damage/scale | Range px / tell | MP / Stamina | Cooldown | Release / total | Telegraph | Impact windows / count | Recovery | Condition / behavior | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `mage.elemental_bolt` Elemental Bolt | Goblin / Orc | wand + Orb | ×1.05 configured element | 176 · narrow path · Gather light at focus | 8 / 0 | 5000 | 400 / 700 | 0–400 | — / 0 | 300 | Configured element and Orb | Implemented |
| `mage.arcane_barrier` Arcane Barrier | Goblin / Orc | wand + Spellbook | Utility | 0 · self · Raise casting focus | 12 / 0 | 12000 | 350 / 600 | 0–350 | — / 0 | 250 | Self shield, 12% maximum HP | Implemented |
| `mage.elemental_burst` Elemental Burst | Goblin / Orc | staff | ×1.2 configured element | 160 · circle r48 · Mark ground and raise focus | 14 / 0 | 10000 | 600 / 1100 | 0–600 | 600–700 / 1 | 400 | Configured element and eligible target | Implemented |

### Shaman

| ID / name | Species | Requirement | Damage/scale | Range px / tell | MP / Stamina | Cooldown | Release / total | Telegraph | Impact windows / count | Recovery | Condition / behavior | State |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `shaman.healing` Healing | Goblin / Orc | staff_1h | Utility | 128 · single target · Raise focus toward ally | 12 / 0 | 12000 | 350 / 600 | 0–350 | — / 0 | 250 | Living eligible ally below 70% HP | Implemented |
| `shaman.empower` Empower | Goblin / Orc | staff | Utility | 128 · single target · Raise focus toward ally | 10 / 0 | 12000 | 350 / 600 | 0–350 | — / 0 | 250 | Eligible ally without active Empower | Implemented |
| `shaman.curse` Curse | Goblin / Orc | wand + Spellbook | Utility | 128 · single target · Point focus at target | 10 / 0 | 10000 | 350 / 600 | 0–350 | — / 0 | 250 | Applies curse through target hook | Implemented |

## Slime skills

Natural offense uses base Enemy damage and the action clip. Separate numerical recovery and telegraph fields are unavailable where the clip drives both. The Phase 2B.4 report identifies provisional numbers.

| Runtime variant / action | Skill | Type / effect | Range px | MP / Stamina / CD ms | Cast / impact metadata | AI / behavior |
| --- | --- | --- | --- | --- | --- | --- |
| Green / `attack_elastic` | Elastic Strike | physical / utility | 69 | 0 / 8 / 3000 | 750 ms; active 300–450 | Physical strike; 7 stamina pressure |
| Blue / `attack_spit` | Water Splash | water | 225 | 5 / 8 / 4000 | 850 ms; active 340–510 · release 425 ms | Wet |
| Red / `attack_body_slam` | Flame Burst | fire | 58 | 5 / 8 / 4000 | 700 ms; active 280–420 | Burn / Ignite |
| Yellow / `attack_body_slam` | Electric Pulse | electric | 60 | 5 / 8 / 4000 | 700 ms; active 280–420 | Paralyze |
| Purple / `attack_body_slam` | Poison Pool | earth | 55 | 5 / 8 / 5000 | 700 ms; active 280–420 | 2 s ground pool; up to 4 ticks every 500 ms; Earth / Poison |
| Orange / `attack_elastic` | Earth Prison | earth | 69 | 5 / 8 / 4000 | 750 ms; active 300–450 | Earth / Bind |
| Cyan / `attack_body_slam` | Frost Nova | ice | 60 | 5 / 8 / 4000 | 700 ms; active 280–420 | Slow / Frozen |
| White / `attack_spit` | Wind Blast | wind | 225 | 5 / 8 / 4000 | 850 ms; active 340–510 · release 425 ms | Blind and extra raw push +5 |
| Pink / `healing_pulse` | Healing Pulse | physical / utility | 180 | 0 / 0 / 8000 | 600 ms heal cast | Heal 10% to self or allied Slime; living ally below 70% on resolution |
| Black / `passive` | Life Absorption | physical / utility | 0 | 0 / 0 / 0 | Passive; no clip | Heals 10% of actual HP damage (15% with EM04); physical |

## Fire Dragon skills

| Action ID | Skill | Type / raw scaling | Range px | MP / Stamina / CD ms | Cast / impact metadata | Activation / stamina pressure |
| --- | --- | --- | --- | --- | --- | --- |
| `attack_bite` | Dragon Bite | physical · ×1 before modifiers | 282 | 0 / 20 / 550 | 900 ms; active 450–579 | Eligible range / target. 25 |
| `attack_claw` | Claw Strike | physical · ×1 before modifiers | 145 | 0 / 20 / 550 | 1000 ms; active 429–643 | Eligible range / target. 20 |
| `attack_tail` | Tail Sweep | physical · ×1 before modifiers | 178 | 0 / 20 / 550 | 1400 ms; active 622–933 | Tail hurtbox, can turn before commit. 30 |
| `attack_stomp` | Ground Slam | physical · ×1 before modifiers | 131 | 0 / 20 / 550 | 1300 ms; active 650–813 · ground impact 650 ms | Eligible range / target. 40 |
| `attack_fire_breath` | Fire Breath | fire · ×0.35 each tick | 410 | 10 / 20 / 550 | 2500 ms; active 938–1875 · release 938 ms | Active cone pulses every 250 ms. 3 |
| `attack_fireball` | Fire Projectile | fire · ×1 before modifiers | 460 | 10 / 20 / 550 | 1500 ms; active 844–938 · release 844 ms | Eligible range / target. 0 |

| Deferred | Status |
| --- | --- |
| Wing Gust | No shipped action, clip and combat event |
| Dragon Roar | No shipped action, clip and combat event |

## Additional runtime behavior

| Skill | Effect or event detail |
| --- | --- |
| `warrior.battle_cry` | Same-species allies +12% outgoing damage for 3 s |
| `defender.protective_stance` | Self/nearby same-species allies take −15% damage for 2 s |
| `defender.shield_wall` | Guard stance lasts 2 s; needs a compatible shield |
| `berserker.rage` | +20% outgoing and +10% taken for 3 s |
| `assassin.stealth` | Concealment for 2 s, cancels on attack |
| `mage.arcane_barrier` | 12% max HP barrier for 2 s |
| `archer.multi_shot` | Three spread projectiles with a shared one-hit-per-target set |
| `marksman.rapid_reload` | Requires reload active at release; removes 450 ms |
| `shaman.healing` | Revalidates living ally below 70% HP in range; restores 10% max HP |
| `shaman.empower` | +15% outgoing damage for 3 s; needs an unempowered ally |
| `shaman.curse` | Applies Slow in range |
| `knight.execution` | Uses 1.60× when Player HP is at most 25% |
| `knight.charge` | Moves during the cast and stops on first valid contact |
| `berserker.whirlwind` | Three impact checks, reduced stamina pressure per hit |
| `brawler.rapid_punch` | Three impact checks, reduced stamina pressure per hit |
| `rogue.retreat` | Moves backward; only available within 40 px |
| `archer.quick_escape` | Moves backward; only available within 40 px |
| `marksman.explosive_bolt` | Projectile carries its explosive-on-impact flag |
| `assassin.shadow_strike` | Can contact during forward travel |
| `mage.elemental_burst` | Checks contact around the saved aim point |

Hit statuses are explicit where a skill applies one. Other elemental attacks use the standard buildup rules, and impact/pressure can trigger the general combat resolver. Incoming interruptions and target/resource revalidation still apply.

## Natural skill recovery and tells

For clip-driven skills use the active-window end as the end of authored contact. The remaining clip is recovery; it varies by species skill. Green Elastic is 300 ms after the last active window, Fire Dragon Tail 467 ms and Bite 321 ms. Telegraph is drawn from pre-active/release timing; a separate authoritative per-skill telegraph duration is absent for these clips. Healing Pulse and Life Absorption do not use an attack hit window.

## Sources

- [src/pixi/enemyHumanoidSkills.ts](../../src/pixi/enemyHumanoidSkills.ts)
- [src/pixi/enemySkillCore.ts](../../src/pixi/enemySkillCore.ts)
- [src/pixi/enemyNaturalSkills.ts](../../src/pixi/enemyNaturalSkills.ts)
- [src/pixi/enemies.ts](../../src/pixi/enemies.ts)
- [src/pixi/encounter.ts](../../src/pixi/encounter.ts)
- [src/assets/enemies/skills.json](../../src/assets/enemies/skills.json)
- [src/assets/enemies/clips.json](../../src/assets/enemies/clips.json)
- [docs/enemies/phase-2b3-status.md](../../docs/enemies/phase-2b3-status.md)
- [docs/enemies/phase-2b4-species-skills.md](../../docs/enemies/phase-2b4-species-skills.md)
