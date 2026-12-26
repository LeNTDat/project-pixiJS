# Enemy Ranks and Modifiers

[Wiki index](README.md)

Rank applies to natural HP, Mana, Stamina, damage and Armor before adding generated gear. Rank and AI Tier are independently assigned. Generation only applies to eligible humanoids. Modifier count and encounter selection in the approved design are descriptive: the current runtime consumes configured IDs and does not roll the design count automatically.

| Rank | Natural HP / MP / Sta / damage / Armor × | Stagger / Guard Break ms | Ordinary rarity and Set weights C/U/R/L/Set | Max Legendary | Starting durability % | Design Modifier count |
| --- | --- | --- | --- | --- | --- | --- |
| Normal | 1 / 1 / 1 / 1 / 1 | 1200 / 1800 | 84 / 15 / 1 / 0 / 0 | 0 | 20–65 | 0 |
| Veteran | 1.3 / 1.1 / 1.1 / 1.1 / 1.1 | 1100 / 1650 | 60 / 32 / 8 / 0 / 0 | 0 | 30–75 | 0–1 |
| Elite | 2 / 1.25 / 1.2 / 1.25 / 1.25 | 1000 / 1500 | 25 / 50 / 24 / 0.8 / 0.2 | 1 | 40–80 | 1 |
| Champion | 3.5 / 1.5 / 1.4 / 1.4 / 1.35 | 900 / 1350 | 10 / 35 / 51 / 3 / 1 | 2 | 50–85 | 2 |
| Mini Boss | 7 / 2 / 1.75 / 1.6 / 1.5 | 800 / 1200 | 0 / 20 / 65 / 10 / 5 | 3 | 60–90 | 3 |
| Boss | 15 / 3 / 2 / 1.8 / 1.75 | 600 / 1000 | 0 / 5 / 60 / 20 / 15 | 5 | 70–95 | 3–4 |

## Equipment slot weights (%)

| Rank | Main hand | Off-hand | Head | Chest | Legs | Hands | Feet | Ring 1 | Ring 2 | Necklace | Seal |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Normal | 100 | 30 | 20 | 40 | 30 | 15 | 25 | 5 | 2 | 5 | 0 |
| Veteran | 100 | 50 | 40 | 65 | 50 | 35 | 45 | 15 | 10 | 15 | 5 |
| Elite | 100 | 70 | 65 | 85 | 75 | 60 | 70 | 35 | 25 | 35 | 15 |
| Champion | 100 | 85 | 85 | 100 | 90 | 80 | 90 | 60 | 50 | 60 | 35 |
| Mini Boss | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 85 | 75 | 85 | 65 |
| Boss | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 | 100 |

Off-hand is conditional on main-hand compatibility, with Defender mandatory. Set requires an eligible unique definition and minimum level. The successive Set-piece gates are 100%, 75%, 40%, 10%, 1%, then 0.5% through piece 10 and 0.1% for piece 11. Completion additionally multiplies that gate by 20% / 15% / 10% / 5% for sizes 2–5 and 1% for larger sets. Failed Set gate rerolls allowed non-Set rarities. These are conditional draw weights and gates rather than unconditional equip rates. Durability is rolled between rounded integer bounds. Enemy broken pieces are removed and may cause fallback; Set pieces can repair by 1 per 30 seconds of equipped time before destruction.

## Material generation weights

| Enemy level | Iron | Steel | Platinum | Mithril | Orichalcum | Adamantite |
| --- | --- | --- | --- | --- | --- | --- |
| 1–7 | 100 | 0 | 0 | 0 | 0 | 0 |
| 8–15 | 65 | 35 | 0 | 0 | 0 | 0 |
| 16–23 | 15 | 55 | 30 | 0 | 0 | 0 |
| 24–29 | 0 | 20 | 55 | 25 | 0 | 0 |
| 30–35 | 0 | 5 | 25 | 50 | 20 | 0 |
| 36–39 | 0 | 0 | 15 | 35 | 50 | 0 |
| 40 | 0 | 0 | 5 | 25 | 60 | 10 |

## Modifier registry

| ID | Category | Name | Effect / activation | Interaction |
| --- | --- | --- | --- | --- |
| EM01 | Offensive | Brutal | +20% Physical Damage | Once per configured ID / applicable event |
| EM02 | Offensive | Deadly | +10 percentage points Critical Rate | Once per configured ID / applicable event |
| EM03 | Offensive | Berserk | +30% Damage while below 30% HP | Once per configured ID / applicable event |
| EM04 | Offensive | Vampiric | Restore HP equal to 5% of direct damage dealt | Once per configured ID / applicable event |
| EM05 | Offensive | Piercing | Ignore 20% of target Armor | Once per configured ID / applicable event |
| EM06 | Offensive | Empowered | Every fifth successful attack deals 50% additional damage | Once per configured ID / applicable event |
| EM07 | Defensive | Armored | +30% Armor | Once per configured ID / applicable event |
| EM08 | Defensive | Colossal | +30% Maximum HP | Once per configured ID / applicable event |
| EM09 | Defensive | Unyielding | +20% Max Stamina, +15% Stamina Regen. Restore 40% instead of 30% on recovery from Stagger or Guard Break. Cannot stack with itself. | Once per configured ID / applicable event |
| EM10 | Defensive | Regenerating | After 5 seconds without taking damage, restore 0.5% of maximum HP per second | Once per configured ID / applicable event |
| EM11 | Defensive | Resistant | +15 percentage points to all elemental resistances | Once per configured ID / applicable event |
| EM12 | Defensive | Thorned | Reflect 10% of actual melee damage received | Once per configured ID / applicable event |
| EM13 | Elemental | Earthen | +20% Earth | Existing Poison channel processing |
| EM14 | Elemental | Burning | +20% Fire | Existing Burn channel processing |
| EM15 | Elemental | Tidal | +20% Water | Existing Wet channel processing |
| EM16 | Elemental | Frozen | +20% Ice | Existing Frozen channel processing |
| EM17 | Elemental | Storm | +20% Wind | Existing Blind channel processing |
| EM18 | Elemental | Electrified | +20% Electric | Existing Paralyze channel processing |

The hit pipeline deduplicates IDs by membership check. Secondary/reflected effects have origin guards. The design recommends one elemental modifier by default; configurable lists and test fixtures can combine IDs. All actual statuses for each channel follow [combat statistics](combat-statistics.md). Damage channel headings in the design are shorter than runtime status mappings. No reward or loot multipliers are implemented here.

## Sources

- [src/pixi/enemyStats.ts](../../src/pixi/enemyStats.ts)
- [src/pixi/enemyEquipment.ts](../../src/pixi/enemyEquipment.ts)
- [src/pixi/enemyPowers.ts](../../src/pixi/enemyPowers.ts)
- [src/pixi/encounter.ts](../../src/pixi/encounter.ts)
- [src/pixi/enemies.ts](../../src/pixi/enemies.ts)
- [src/pixi/status.ts](../../src/pixi/status.ts)
- [docs/enemies/enemy-rank.md](../../docs/enemies/enemy-rank.md)
- [docs/enemies/enemy-equipment-generation.md](../../docs/enemies/enemy-equipment-generation.md)
- [docs/enemies/phase-3.4-durability-weight.md](../../docs/enemies/phase-3.4-durability-weight.md)
