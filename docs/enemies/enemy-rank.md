# Enemy Rank and Modifiers — V1

All numerical values are approved V1 defaults subject to future gameplay balancing. Future implementation must centralize them in configurable balance data and keep numeric tuning constants out of gameplay logic. V1 covers levels 1–40. World Boss is outside scope.

## Composition

Species, Class, Rank, Level, AI Tier, Equipment and Modifiers are independent components. Rank sets combat strength, modifier capacity, equipment quality preferences and reward multipliers. Any species or class can have its rank configured independently of level and intelligence. Preferred AI tiers guide encounter design only. Changing rank never changes AI Tier automatically. See [Enemy Behavior AI](enemy-ai.md) for tactical capabilities and decisions.

## Rank defaults

Combat columns are multipliers applied to level-scaled statistics.

| Rank | Name color | HP | MP | Stamina | Damage | Armor |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Normal | `#E0E0E0` | 1 | 1 | 1 | 1 | 1 |
| Veteran | `#56D88A` | 1.3 | 1.1 | 1.1 | 1.1 | 1.1 |
| Elite | `#569DFF` | 2 | 1.25 | 1.2 | 1.25 | 1.25 |
| Champion | `#BD78FF` | 3.5 | 1.5 | 1.4 | 1.4 | 1.35 |
| Mini Boss | `#FF9D42` | 7 | 2 | 1.75 | 1.6 | 1.5 |
| Boss | `#FF545D` | 15 | 3 | 2 | 1.8 | 1.75 |

For V1 currency use the [Copper table](../economy/currency.md) directly. The historical Gold column does not multiply these rewards.

| Rank | EXP × | Gold × | Visual scale × | Modifiers | Preferred AI Tier | Special skills |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| Normal | 1 | 1 | 1 | 0 | 1–2 | Unspecified |
| Veteran | 1.5 | 1.5 | 1 | 0–1 | 2–3 | Unspecified |
| Elite | 3 | 2 | 1.05 | 1 | 2–3 | Optional |
| Champion | 5 | 3 | 1.10 | 2 | 3–4 | 1 |
| Mini Boss | 10 | 5 | 1.20 | 3 | 3–5 | 1–2 |
| Boss | 25 | 10 | 1.35 | 3–4 | 4–5 | Individually designed |

## Stat calculation

Follow [enemy scaling](enemy-scaling.md) and [unified Stamina](enemy-stamina.md). Apply each combat column once to natural derived statistics before equipment.

Rank never directly increases attack speed or movement speed. Preserve existing elemental resistances, interactions, status buildup rules and thresholds. Allow species-specific overrides and visual scale limits for unusually large enemies.

## Modifier catalog

| ID | Offensive | Effect |
| --- | --- | --- |
| EM01 | Brutal | +20% Physical Damage |
| EM02 | Deadly | +10 percentage points Critical Rate |
| EM03 | Berserk | +30% Damage while below 30% HP |
| EM04 | Vampiric | Restore HP equal to 5% of direct damage dealt |
| EM05 | Piercing | Ignore 20% of target Armor |
| EM06 | Empowered | Every fifth successful attack deals 50% additional damage |

| ID | Defensive | Effect |
| --- | --- | --- |
| EM07 | Armored | +30% Armor |
| EM08 | Colossal | +30% Maximum HP |
| EM09 | Unyielding | +20% Max Stamina, +15% Stamina Regen. Restore 40% instead of 30% on recovery from Stagger or Guard Break. Cannot stack with itself. |
| EM10 | Regenerating | After 5 seconds without taking damage, restore 0.5% of maximum HP per second |
| EM11 | Resistant | +15 percentage points to all elemental resistances |
| EM12 | Thorned | Reflect 10% of actual melee damage received |

| ID | Elemental | Added damage | Status buildup |
| --- | --- | --- | --- |
| EM13 | Earthen | +20% Earth | Poison |
| EM14 | Burning | +20% Fire | Burn |
| EM15 | Tidal | +20% Water | Wet |
| EM16 | Frozen | +20% Ice | Frozen |
| EM17 | Storm | +20% Wind | Blind |
| EM18 | Electrified | +20% Electric | Paralyze |

### Generation and activation

- Generate the rank's modifier count once per enemy instance using configurable weights. Never reroll during combat or repeat a modifier ID.
- Allow at most one elemental modifier by default. Boss configurations may override this limit and may specify predefined combinations.
- Keep modifiers independent of Equipment Traits. Apply elemental buildup through the existing thresholds.
- Activate each modifier at most once per originating hit. Reflected damage cannot trigger another reflection. Prevent secondary effects from recursively triggering themselves or each other.

## Initial species names

| Rank | Slime | Goblin | Orc | Dragon |
| --- | --- | --- | --- | --- |
| Normal | Slime | Goblin | Orc | Dragon Whelp |
| Veteran | Greater Slime | Goblin Veteran | Orc Veteran | Young Dragon |
| Elite | Giant Slime | Goblin Elite | Orc Elite | Dragon |
| Champion | Royal Slime | Goblin Captain | Orc Champion | Elder Dragon |
| Mini Boss | Slime Lord | Goblin Chieftain | Orc Chieftain | Ancient Dragon |
| Boss | Slime King | Goblin King | Orc Warlord | Dragon Emperor |

## Humanoid equipment distribution

Use [equipment generation](enemy-equipment-generation.md) for independent slot rolls, rarity and limits. These replace the old slot ranges. See [compatibility](enemy-equipment.md).

## Spawn distribution

| Standard random pool | Weight |
| --- | ---: |
| Normal | 70% |
| Veteran | 20% |
| Elite | 8% |
| Champion | 2% |
| Total | 100% |

Allow regional and encounter-specific overrides. Exclude both higher ranks from the standard pool. Place Mini Bosses at designated locations, in horde encounters, Bandit Camps or dungeons. Place Bosses in boss rooms, special encounters or individually configured locations, or trigger them through quest conditions.

## Boss phases

Configure up to four phases per Boss. Each Boss may use a subset and customize its thresholds, abilities and behavior. The Dragon Emperor column illustrates one configuration.

| Phase | Remaining HP | Behavior | Dragon Emperor example |
| --- | --- | --- | --- |
| 1 | Above 70% | Basic attacks and initial abilities | Bite, Claw Strike, Tail Swipe |
| 2 | Above 40% through 70% | Unlock abilities and change tactics | Fireball, Wing Blast |
| 3 | Above 15% through 40% | Increase pressure and combine skills | Fire Breath, Ground Stomp |
| Enrage | At or below 15% | Boss-specific enhancements | +20% Damage, −20% Skill Cooldown |

## Visual identification

| Rank | Visual cue |
| --- | --- |
| Normal | Standard appearance |
| Veteran | Improved equipment quality |
| Elite | Subtle outline and Elite icon |
| Champion | Distinct emblem and particles |
| Mini Boss | Unique aura |
| Boss | Dedicated visual identity and effects |

The future enemy HUD should show a rank icon, rank-colored name, level, HP and Stamina bars, modifier icons, buffs, debuffs and Boss phase markers. Keep AI Tier hidden from normal players.
