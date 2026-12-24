# Enemy Classes V1

Approved design direction for enemies only. The roster comprises 12 shared humanoid classes, 10 Slime variants and 6 Dragon classes. Class Skills are enemy-exclusive. Eligible humanoids may switch weapons starting at AI Tier 3. Numerical balance values, proposed humanoid skill names and switching timings are configurable V1 defaults for future playtesting. This specification describes future behavior.

## Responsibilities and scope

Class defines combat role, preferred weapons, engagement distance, candidate skills, tactics and secondary loadout preferences. Configure Class independently of Species, Rank, Level, AI Tier, Equipment and Modifiers. Species constrains anatomy and innate abilities. Equipment determines available physical actions. Rank governs access to advanced abilities.

Use [Enemy Behavior AI](enemy-ai.md) for decision capabilities, reaction delays and Utility AI. Use [Enemy Rank and Modifiers](enemy-rank.md) for rank balance, equipment distribution and modifier restrictions. Class tier ranges are preferences. They never automatically change an assigned AI Tier.

Player classes, skills, controls, equipment rules, statistics and loadouts remain independent. Never restrict Player gear by enemy class, place enemy skills in Player inventory or ability slots, or enable Player switching through these rules. Future enemy systems may reuse equipment definitions, combat calculations, damage and resistance systems, status effects, animation metadata and projectile behavior.

## Shared humanoid classes

Goblin and Orc weights each total 100%. Regions and encounters may override these distributions. [Equipment compatibility](enemy-equipment.md) governs primary generation. The switching table separately lists tactical alternatives.

| Class | Role | AI Tier | Goblin | Orc | Proposed Class Skills |
| --- | --- | --- | ---: | ---: | --- |
| Warrior | Balanced melee | 2–3 | 15% | 25% | Power Strike, Shield Bash, Battle Cry |
| Defender | Tank and ally protection | 2–4 | 5% | 12% | Taunt, Shield Wall, Protective Stance |
| Berserker | Aggressive heavy melee | 2–4 | 3% | 18% | Rage, Whirlwind, Earth Splitter |
| Knight | Heavy melee and punishment | 3–4 | 2% | 8% | Heavy Cleave, Charge, Execution |
| Spearman | Melee distance control | 2–3 | 8% | 10% | Piercing Thrust, Sweeping Strike, Impale |
| Rogue | Fast hit-and-retreat combat | 2–3 | 20% | 3% | Quick Stab, Throwing Blade, Retreat |
| Assassin | Flanking and assassination | 3–5 | 10% | 2% | Stealth, Backstab, Shadow Strike |
| Brawler | Close-range rapid combat | 2–4 | 2% | 8% | Rapid Punch, Uppercut, Crushing Blow |
| Archer | Sustained ranged combat | 2–4 | 15% | 4% | Multi Shot, Piercing Arrow, Quick Escape |
| Marksman | High-damage ranged combat | 2–4 | 8% | 3% | Power Shot, Rapid Reload, Explosive Bolt |
| Mage | Offensive magic | 2–5 | 7% | 2% | Elemental Bolt, Arcane Barrier, Elemental Burst |
| Shaman | Healing, support and debuffs | 3–5 | 5% | 5% | Healing, Empower, Curse |

## Approved Slime variants

| ID | Color | Class | Damage | Role | Effects and attributes |
| --- | --- | --- | --- | --- | --- |
| SL01 | Green | Common Slime | Physical | Balanced | None |
| SL02 | Blue | Aqua Slime | Water | Elemental control | Wet buildup |
| SL03 | Red | Flame Slime | Fire | Damage over time | Burn and Ignite |
| SL04 | Yellow | Thunder Slime | Electric | Disruption | Paralyze buildup |
| SL05 | Purple | Venom Slime | Earth | Damage over time | Poison buildup |
| SL06 | Cyan | Frost Slime | Ice | Crowd control | Slow and Frozen buildup |
| SL07 | Pink | Healing Slime | Physical | Support | Healing Pulse |
| SL08 | Black | Vampire Slime | Physical | Offensive sustain | Life Absorption |
| SL09 | White | Wind Slime | Wind | Disruption | Blind buildup |
| SL10 | Orange | Boulder Slime | Earth | Defensive control | Bind buildup, higher Armor |

### Damage and status rules

Physical is separate from the six elements. Green, Pink and Black deal Physical damage. Purple and Orange share Earth damage, with distinct status effects, attributes and tactics. Preserve the counter cycle below. Each element counters the next.

**Fire → Earth → Electric → Wind → Ice → Water → Fire**

Use existing status buildup mechanics, thresholds and interactions. No Light or Dark elements, corresponding resistances, new damage calculations or additional interaction systems are introduced. EM18 uses Electric. See [growth](enemy-attributes.md), [resistance](enemy-resistance.md) and [unified Stamina](enemy-stamina.md). Boulder Slime uses natural growth without an extra stability bonus.

### SL07 — Healing Pulse

Active innate support ability. Pink retains Physical damage. The target must be below 70% HP. Heal one target for 10% of that target's maximum HP, capped at its maximum. Range is 180 logical pixels, cast time is 600 ms and cooldown is 8 seconds.

Only the living, undefeated caster and living, undefeated allied Slimes of any color in range qualify. Exclude Goblins, Orcs, Dragons, the Player, non-allied Slimes and all dead or defeated entities.

1. Below 30% HP, heal the caster first.
2. Otherwise, select the eligible allied Slime other than the caster with the lowest remaining HP percentage.
3. If no such ally qualifies, heal the caster if below 70% HP. Otherwise do not cast.

At exactly 30% HP the caster yields priority to eligible allies. At exactly 70% HP a target is ineligible. A healthy caster may heal an injured ally.

Reserve pink healing particles, a short pulse animation and a healing effect on the selected target for future artwork.

### SL08 — Life Absorption

Passive innate sustain ability with 10% lifesteal and no cooldown. Black retains Physical damage. Use actual successful direct damage dealt after mitigation. Misses, fully dodged hits, fully prevented damage, reflection, secondary damage and damage over time grant no healing.

Add the existing [EM04 Vampiric modifier](enemy-rank.md#modifier-catalog) rate before calculating one heal per eligible damage event. Cap healing at the caster's maximum HP. With EM04, 10% + 5% = 15% lifesteal. For example, 80 actual direct damage restores up to 12 HP. Never apply a second heal for the same event.

Reserve dark red absorption particles, small healing feedback and a visual connection between target and caster for future artwork.

### Shared animations and compatibility

Preserve all ten approved palettes. Reuse the same geometry for Idle, Walk, Run, Body Slam, Jump Attack, Slime Spit, Elastic Strike, Light Hit, Heavy Hit, Knockdown, Get Up and Death. Differentiate variants through damage, status effects, innate abilities, attributes, combat preferences and compatible visual effects.

All variants support Normal, Veteran, Elite, Champion, Mini Boss and Boss. Class, Rank and AI Tier remain independent. Innate abilities stay available regardless of rank-specific Class Skill allocation. Enemy modifiers may coexist with them under existing stacking, uniqueness and activation restrictions. Slimes do not use humanoid equipment.

## Dragon classes

| Class | Element |
| --- | --- |
| Fire Dragon | Fire |
| Frost Dragon | Ice |
| Storm Dragon | Electric |
| Earth Dragon | Earth |
| Wind Dragon | Wind |
| Sea Dragon | Water |

Fire Dragon is planned first. Reserve the remaining five for future artwork and gameplay. Reuse Fire Dragon combat animations where appropriate.

## Enemy Class Skills

Each humanoid class offers three candidates. Compatible basic attacks remain available. Count Class Skills separately from innate species actions and rank-specific special abilities.

| Rank | Proposed Class Skill allocation |
| --- | --- |
| Normal | 0 |
| Veteran | 0–1 |
| Elite | 1 |
| Champion | 2 |
| Mini Boss | 2–3 |
| Boss | 3 plus individually configured Boss Skills |

Future definitions require a unique skill ID, class restrictions, weapon requirements, resources, cooldown, casting duration, attack range, damage type, status effects, animation reference, target selection and AI activation conditions. Record missing animations and effects as future requirements. Candidate names alone do not establish asset or runtime availability.

## Enemy weapon switching

Only compatible humanoid enemies at AI Tier 3 or higher may use up to two loadouts. Proposed switch duration is 500 ms, cooldown is 5,000 ms and stamina cost is 0.

| Class | Primary | Secondary |
| --- | --- | --- |
| Warrior | Sword + Shield | Spear |
| Defender | Hammer + Big Shield | Sword + Shield |
| Berserker | Great Axe | Axe |
| Knight | Great Sword | Sword + Shield |
| Spearman | Spear | Sword |
| Rogue | Dagger | Shuriken |
| Assassin | Dual Dagger | Shuriken |
| Brawler | Cestus | Unarmed Fist |
| Archer | Bow + Arrow Quiver | Dagger |
| Marksman | Crossbow + Bolt Quiver | Sword |
| Mage | Staff 2H | Wand + Orb |
| Shaman | Staff 1H + Spellbook | Wand + Shield |

Require an existing compatible alternative, an expired switch cooldown and a tactical benefit. Disallow switching during committed attacks, stagger or incapacitation. Utility AI evaluates positioning and configurable minimum and maximum engagement distances. Use distinct switch-in and switch-out thresholds to avoid oscillation near a range boundary.

Preserve inactive item instances, durability and cooldowns. Never create free equipment or reset skill cooldowns when switching. Recalculate equipment-derived statistics on change. Only the active loadout contributes its weapon statistics, Traits and Set bonuses. Respect two-handed and paired weapon restrictions and the matching Bow and Crossbow Quiver exceptions.

### Decisions for future balancing

- Set engagement thresholds per loadout and decide how inactive items count against humanoid rank equipment budgets. Use the independent slot rolls from [generation](enemy-equipment-generation.md).
- Define skill-specific costs, cooldowns, animation and effect dependencies. Keep rank special abilities and the proposed Class Skill counts separate.
- Tune Boulder Slime's Armor increase without changing rank multipliers.
