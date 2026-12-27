# Combat Statistics Glossary

[Wiki index](README.md)

The tables describe the implemented stats and selected action modifiers. Percent and percentage-point values follow the cited formula. An affix cell means the ID can actually roll in either ordinary gear or a Set enchant. Base ratings, Enemy Modifiers and fixed Set effects have separate sources.

## Primary attributes

| Property ID | Display / meaning | Unit | Formula / use | Cap / limit | Sources | Random affix |
| --- | --- | --- | --- | --- | --- | --- |
| CON | Constitution | points | 2 Armor and 5 HP per point before gear/Set; also regen and push resistance | No general cap registered | Stats, equipment, Set | Yes |
| STR | Strength | points | Carry = 20 + 2×STR; generic melee bonus = 1.5×STR | — | Stats, gear, Set | Yes |
| AGI | Agility | points | Movement and dodge window; contributes to crit | — | Stats, gear, Set | Yes |
| DEX | Dexterity | points | Ranged accuracy, weapon scaling and crit chance | — | Stats, gear, Set | Yes |
| INT | Intelligence | points | 3 MP and 0.15 MP/s per point; magic scaling | — | Stats, gear, Set | Yes |

## Resources

| Property ID | Display / meaning | Unit | Formula / use | Cap / limit | Sources | Random affix |
| --- | --- | --- | --- | --- | --- | --- |
| health | Maximum HP | HP | round((50 + 5×CON + flat HP) × applicable Set factors) + 5×(Player Level−1) | — | Gear, CON, Rank, Set and Modifiers | Yes |
| mana | Maximum Mana | MP | round((20 + 3×INT + flat MP + focus MP) × applicable Set factors) | — | Gear, INT, focus, Rank and Set | Yes |
| stamina | Maximum Stamina | points | Player default 100 plus effective equipment contribution; Enemy scales species base with allocated growth and Rank | — | Configuration, gear, Rank and EM09 | Yes |
| hpRegen | HP regeneration | HP/s | 0.2 + 0.05×CON + flat regen, then eligible multipliers | Limited by HP max | CON, affix, Set, Trait and Burn | Yes |
| mpRegen | Mana regeneration | MP/s | 0.5 + 0.15×INT + flat regen, then eligible multipliers | Limited by Mana max | INT, affix, Set, Trait | Yes |
| stRegen | Stamina regeneration | % | Player idle 15/s and walk 10/s before multipliers; desired delay 750 ms | Limited by max | Config, gear, fatigue, weight and Enemy EM09 | Yes |

## Offensive statistics

| Property ID | Display / meaning | Unit | Formula / use | Cap / limit | Sources | Random affix |
| --- | --- | --- | --- | --- | --- | --- |
| physical | Physical damage | damage | Weapon base × grade + relevant weighted attributes and additions | Mitigation applied after channels | Weapon, stats, gear, Set and Traits | Yes |
| melee | Melee damage bonus | damage | Weighted weapon attributes, or generic STR formula, plus flat physical/melee | — | Equipment and STR | Yes |
| ranged | Ranged damage bonus | damage | Weighted weapon attributes, or 1.2×DEX, plus flat physical/ranged | — | Equipment, quiver and DEX | Yes |
| magic | Magic damage bonus | damage | Weighted INT or 1.5×INT; plus focus magic and flat magic | — | INT, focus and gear | Yes |
| criticalChance | Critical rate | % | 5 + 0.4×DEX + 0.1×AGI + bonuses, capped | 65% | Weapon, gear, EM02, Set | Yes |
| criticalDamage | Critical damage | % | 150 + bonus, attack multiplier = value / 100 | 300% | Weapon, gear, Set | Yes |
| accuracy | Ranged accuracy | % | 75 + DEX + accuracy bonus | 100% | DEX, quiver, gear; Blind lowers effective accuracy | Yes |
| speed | Attack speed | % | Action and weapon profile durations adjusted by applicable speed multipliers | Context-dependent | Gear, action configuration and Trembling | Yes |
| velocity | Projectile speed | % | Projectile profile speed scaled by eligible gear | — | Projectile profile and gear | Yes |
| knockback | Knockback | push units | Attack push × 100/(100+resistance), then guard modifier | — | Weapon, gear and guard | Yes |

## Defensive statistics

| Property ID | Display / meaning | Unit | Formula / use | Cap / limit | Sources | Random affix |
| --- | --- | --- | --- | --- | --- | --- |
| armor | Armor | rating | 2×CON + gear, then Set/Rank factors; physical damage × 100/(100+Armor) | No universal Armor cap in formula | CON, gear, Rank, Set and EM07 | Yes |
| resistPush | Knockback resistance | rating | CON × 1.5 + bonuses and guard rating | — | CON, gear, shield and effects | Yes |
| guardEfficiency | Block efficiency | % | Adds to compatible guard reduction where applied; depends on guard profile | Player guard reduction 95% | Off-hand Set enchant and guard | Yes |
| guardSaving | Block stamina reduction | % | Modifies the cost ratio of an absorbed attack | See stamina resolver | Off-hand Set enchant and guard | Yes |

## Movement

| Property ID | Display / meaning | Unit | Formula / use | Cap / limit | Sources | Random affix |
| --- | --- | --- | --- | --- | --- | --- |
| move | Movement speed | % | Clamp(1 + move/100 + 0.02×(AGI−10), 0.5, 1.5) before action/status/load factors | 0.5–1.5× derived | AGI, equipment, effects and action | Yes |
| dodgeInvulnerabilityMs | Dodge invulnerability | ms | Clamp(200+4×AGI,120,320) derived value | 120–320 ms | AGI and applicable conditions | — |

## Equipment / weight / durability

| Property ID | Display / meaning | Unit | Formula / use | Cap / limit | Sources | Random affix |
| --- | --- | --- | --- | --- | --- | --- |
| carryWeight | Carry capacity | weight | 20 + 2×STR | — | STR and effective stats | — |
| weight | Carried weight | weight | Sum of usable carried equipment according to inventory/Enemy load mode; Lightweight adjusts the owning item | Overweight above capacity | Templates, loadout and gear | — |
| durability | Durability | points | Material max × rarity life; wear deducted on relevant confirmed event | 0 to max | Rarity, material, Reinforced and Set repair | — |
| draw | Draw speed | % | Applies on bow draw timing | — | Set enchant and action | Yes |
| reload | Reload speed | % | Applies to crossbow reload timing | — | Set enchant and action | — |
| cast | Cast speed | % | Applies to eligible cast timeline | — | Set enchant and action | Yes |
| manaSaving | Mana cost reduction | % | Cost multiplied by 1−saving/100, then power factors | See payable gate | Gear, Set, Resonance and Traits | Yes |
| buildup | Status buildup bonus | % | Modifies the attack status contribution through status resolver | Threshold per status | Gear, element, attack and Traits | Yes |

## Elemental damage and resistance

| Damage ID / resistance ID | Element | Strong against | Weak against | Formula / limits | Random |
| --- | --- | --- | --- | --- | --- |
| fire / fireRes | fire | earth | water | Affinity ×1.25 strong, ×0.75 weak; damage ×(1−effective resistance/100). Player −50% to +80%; Enemy −75% to +85%. | Yes / Yes |
| earth / earthRes | earth | electric | fire | Affinity ×1.25 strong, ×0.75 weak; damage ×(1−effective resistance/100). Player −50% to +80%; Enemy −75% to +85%. | Yes / Yes |
| electric / electricRes | electric | wind | earth | Affinity ×1.25 strong, ×0.75 weak; damage ×(1−effective resistance/100). Player −50% to +80%; Enemy −75% to +85%. | Yes / Yes |
| wind / windRes | wind | ice | electric | Affinity ×1.25 strong, ×0.75 weak; damage ×(1−effective resistance/100). Player −50% to +80%; Enemy −75% to +85%. | Yes / Yes |
| ice / iceRes | ice | water | wind | Affinity ×1.25 strong, ×0.75 weak; damage ×(1−effective resistance/100). Player −50% to +80%; Enemy −75% to +85%. | Yes / Yes |
| water / waterRes | water | fire | ice | Affinity ×1.25 strong, ×0.75 weak; damage ×(1−effective resistance/100). Player −50% to +80%; Enemy −75% to +85%. | Yes / Yes |

The six-element affinity cycle is **Fire → Earth → Electric → Wind → Ice → Water → Fire**. Neutral affinity has no matchup multiplier. Natural elemental Enemy weaknesses and resistances are listed in [species](enemies.md). There is no Light or Dark channel.

## Status effects

| ID | Display | Buildup threshold | Duration (ms) | Effect | Random affix |
| --- | --- | --- | --- | --- | --- |
| poison | Poison | 20 | 6000 | HP loss per second | No direct roll; see buildup / channels |
| burn | Burn | 25 | 5000 | Half HP recovery | No direct roll; see buildup / channels |
| ignite | Ignite | 20 | 5000 | 1% resolved fire per second | No direct roll; see buildup / channels |
| slow | Slow | 25 | 3000 | −30% movement | No direct roll; see buildup / channels |
| confuse | Confuse | 20 | 2000 | Reverse movement | No direct roll; see buildup / channels |
| paralyze | Paralyze | 20 | 1500 | No actions | No direct roll; see buildup / channels |
| blind | Blind | 25 | 3000 | −40 accuracy | No direct roll; see buildup / channels |
| frozen | Frozen | 20 | 2000 | No movement or attacks | No direct roll; see buildup / channels |
| wet | Wet | 50 | 5000 | −20 electric RES | No direct roll; see buildup / channels |
| bind | Bind | 20 | 2500 | No movement | No direct roll; see buildup / channels |
| trembling | Trembling | 25 | 3000 | −25% attack speed | No direct roll; see buildup / channels |
| overbalance | Overbalance | 20 | 800 | Interrupt and stagger | No direct roll; see buildup / channels |

## Stamina and guard

| Mechanic | Rules |
| --- | --- |
| Stamina recovery | Spend on actions and confirmed enemy pressure where defined. Empty stamina exposes Exhausted; overflow or failed guard transitions can stagger or break guard. |
| Block timing | Player base Perfect Block window 150 ms; valid direction depends on guard arc. Shield/Big Shield use physical and element-specific reduction. Orb/Spellbook provide broad magic defense as documented in Off-hand. |
| Status runtime | Water applies Wet; Fire applies Burn/Ignite; Earth applies Poison/Bind; Ice applies Frozen and specific sources can add Slow; Wind applies Blind; Electric applies Paralyze. Contact, status decay and immunity use the resolver. |
| Removed or unsupported stats | Poise, Magic Defense and Stamina Damage Resistance are not independent current ratings. |

## Application order and caps

Enemy reception uses its resistance clamp directly. Player and training-dummy resolution also evaluates elemental affinity. Guard efficiency multiplies grade-derived guard scale before the resolver bounds effectiveness. Bow draw, crossbow reload and Wand/Staff cast use the relevant clip divisor based on 1 + roll/100. Enemy and Player timing can differ. All primary attribute affixes add after the base stat is established.

See [Player resource level scaling](progression.md) for Player-only changes to Mana and Stamina maxima and natural recovery.

## Sources

- [src/pixi/rules.ts](../../src/pixi/rules.ts)
- [src/pixi/elements.ts](../../src/pixi/elements.ts)
- [src/pixi/balance.ts](../../src/pixi/balance.ts)
- [src/pixi/stamina.ts](../../src/pixi/stamina.ts)
- [src/pixi/status.ts](../../src/pixi/status.ts)
- [src/pixi/arsenal.ts](../../src/pixi/arsenal.ts)
- [src/pixi/inventory.ts](../../src/pixi/inventory.ts)
- [src/pixi/equipmentData.ts](../../src/pixi/equipmentData.ts)
- [src/pixi/enemyStats.ts](../../src/pixi/enemyStats.ts)
- [src/pixi/powers.ts](../../src/pixi/powers.ts)
- [src/pixi/encounter.ts](../../src/pixi/encounter.ts)
