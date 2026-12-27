# Player Resources and EXP

[Wiki index](README.md)

Player resources are derived from the current character Level and equipment. Level 1 adds nothing through level scaling. The Wooden Seal adds its own independent recovery aura when equipped. Enemy stats continue to use the existing Enemy derivation.

| Resource | Level contribution |
| --- | --- |
| Maximum HP | Existing maximum + 5 × (Level − 1) |
| Maximum Mana | Existing maximum + 2 × (Level − 1) |
| Maximum Stamina | Existing maximum + 2 × (Level − 1) |
| Natural Mana regeneration | Natural regen × (1 + 0.02 × (Level − 1)), then add the flat gear roll and apply eligible multipliers |
| Natural Stamina regeneration | Natural regen × (1 + 0.015 × (Level − 1)), with applicable modifiers applied separately |

Stats recalculate on level, attribute and relevant equipment changes. Only current values above a lowered cap are clamped. Spend/recovery timing follows the existing delays.

| Level | HP | Mana | Stamina |
| --- | --- | --- | --- |
| 1 | 100 | 50 | 100 |
| 10 | 145 | 68 | 118 |
| 20 | 195 | 88 | 138 |
| 30 | 245 | 108 | 158 |
| 40 | 295 | 128 | 178 |

Values use default attributes and no equipment bonuses. Natural HP regeneration and Enemy resources are unchanged.

## EXP requirements

Required EXP = round((100 + 35 × (L − 1) + 5 × (L − 1)²) × (1 + 0.08 × D + 0.002 × D²)), with D = max(0, L − 10). Total to Level 40 is **420,685**. Level 40 displays MAX. Surplus passes through level-ups; at cap progression stops.

| Level | EXP to next | Total EXP at level start |
| --- | --- | --- |
| 1 | 100 | 0 |
| 2 | 140 | 100 |
| 3 | 190 | 240 |
| 4 | 250 | 430 |
| 5 | 320 | 680 |
| 6 | 400 | 1000 |
| 7 | 490 | 1400 |
| 8 | 590 | 1890 |
| 9 | 700 | 2480 |
| 10 | 820 | 3180 |
| 11 | 1028 | 4000 |
| 12 | 1273 | 5028 |
| 13 | 1560 | 6301 |
| 14 | 1893 | 7861 |
| 15 | 2277 | 9754 |
| 16 | 2716 | 12031 |
| 17 | 3217 | 14747 |
| 18 | 3784 | 17964 |
| 19 | 4423 | 21748 |
| 20 | 5140 | 26171 |
| 21 | 5942 | 31311 |
| 22 | 6834 | 37253 |
| 23 | 7824 | 44087 |
| 24 | 8918 | 51911 |
| 25 | 10123 | 60829 |
| 26 | 11447 | 70952 |
| 27 | 12898 | 82399 |
| 28 | 14483 | 95297 |
| 29 | 16210 | 109780 |
| 30 | 18088 | 125990 |
| 31 | 20125 | 144078 |
| 32 | 22331 | 164203 |
| 33 | 24713 | 186534 |
| 34 | 27282 | 211247 |
| 35 | 30048 | 238529 |
| 36 | 33018 | 268577 |
| 37 | 36205 | 301595 |
| 38 | 39618 | 337800 |
| 39 | 43267 | 377418 |
| 40 | MAX | 420685 |

## Enemy defeat rewards

Enemy base EXP = 8 + 3 × (Enemy Level − 1). Species multipliers are 1.0 for Slime, 1.2 for Goblin and 1.5 for Orc. Dragon EXP remains deferred. Multiply by rank and then the level-difference gate before rounding the final value. Player Level minus Enemy Level of ≤2 pays 100%, exactly 3 pays 25% and ≥4 pays 0%. No equipment, Modifier or Tier multiplier applies.

| Rank | Multiplier | Slime Lv. 10 | Goblin Lv. 10 | Orc Lv. 10 |
| --- | --- | --- | --- | --- |
| Normal | 1 | 35 | 42 | 53 |
| Veteran | 1.25 | 44 | 53 | 66 |
| Elite | 1.75 | 61 | 74 | 92 |
| Champion | 2.5 | 88 | 105 | 131 |
| Mini Boss | 5 | 175 | 210 | 263 |
| Boss | 10 | 350 | 420 | 525 |

Only final Player-attributed Enemy defeat awards EXP. Death prevention, dummy and manual arena removal are distinct. Level and EXP are saved together with the character inventory. A legacy save without EXP starts its current level at 0 EXP.


## Sources

- [src/pixi/progression.ts](../../src/pixi/progression.ts)
- [src/pixi/playerResources.ts](../../src/pixi/playerResources.ts)
- [src/pixi/character.ts](../../src/pixi/character.ts)
- [src/pixi/enemies.ts](../../src/pixi/enemies.ts)
