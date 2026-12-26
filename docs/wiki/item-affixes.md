# Random Item Affixes

[Wiki index](README.md)

**Ordinary additional properties** use weighted draws without replacement. Grade does not change ranges. Legendary has one standout at the separate range below. The weight applies within each eligible pool and is not an unconditional chance. **Set enchants** roll twice with replacement and use the normal range and uniform pool selection, including duplicate IDs. Fixed Set stats are separate. Matching values aggregate additively before derived calculations. Enemy Modifiers and Traits are separate registries. “—” indicates no separately registered roll or cap in that column. See the combat glossary for downstream limits.

## Offensive

| ID | Display / effect | Unit | Normal roll | Legendary standout | Grade eligibility | Ordinary rarities / weight | Ordinary slots/types | Set enchant slots/types | Downstream cap / status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `physical` | Physical damage | flat | 1–3 | 4–6 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon, ranged weapon, off-hand quiver, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Ring, Necklace, melee weapon | Registered roll; no per-affix cap |
| `melee` | Melee damage | flat | 1–3 | 4–6 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon | melee weapon | Registered roll; no per-affix cap |
| `ranged` | Ranged damage | flat | 1–3 | 4–6 | All valid item grades | Uncommon / Rare / Legendary · 1 | ranged weapon, off-hand quiver | ranged weapon, off-hand quiver | Registered roll; no per-affix cap |
| `magic` | Magic damage | flat | 1–3 | 4–6 | All valid item grades | Uncommon / Rare / Legendary · 1 | magic weapon | Ring, Necklace, magic weapon, off-hand focus | Registered roll; no per-affix cap |
| `criticalChance` | Critical rate | percent | 1–2 | 3–4 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon, ranged weapon, magic weapon, off-hand quiver, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Ring, Necklace, melee weapon, magic weapon, ranged weapon | 65% derived |
| `criticalDamage` | Critical damage | percent | 2–5 | 6–10 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon, ranged weapon, magic weapon, off-hand quiver, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Ring, Necklace, melee weapon, magic weapon, ranged weapon | 300% derived |
| `accuracy` | Accuracy | percent | 1–3 | 4–6 | All valid item grades | Uncommon / Rare / Legendary · 1 | ranged weapon, off-hand quiver | ranged weapon, off-hand quiver | 100% derived |
| `knockback` | Knockback | flat | 1–3 | 4–6 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon, ranged weapon, magic weapon, off-hand quiver, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | melee weapon | Registered roll; no per-affix cap |

## Defensive

| ID | Display / effect | Unit | Normal roll | Legendary standout | Grade eligibility | Ordinary rarities / weight | Ordinary slots/types | Set enchant slots/types | Downstream cap / status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `armor` | Armor | flat | 1–4 | 5–8 | All valid item grades | Uncommon / Rare / Legendary · 4 | off-hand focus, off-hand guard, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Head, Chest, Legs, Feet, Hands, Ring, Necklace, off-hand guard | No fixed Armor rating cap in resolver |
| `resistPush` | Knockback resistance | percent | 2–5 | — | All valid item grades | — | — | Legs, off-hand guard | Registered roll; no per-affix cap |
| `guardEfficiency` | Block efficiency | percent | 1–3 | — | All valid item grades | — | — | off-hand guard | Registered roll; no per-affix cap |
| `guardSaving` | Block stamina reduction | percent | 2–5 | — | All valid item grades | — | — | off-hand guard | Registered roll; no per-affix cap |

## Primary attributes

| ID | Display / effect | Unit | Normal roll | Legendary standout | Grade eligibility | Ordinary rarities / weight | Ordinary slots/types | Set enchant slots/types | Downstream cap / status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `STR` | STR | flat | 1–2 | 3–4 | All valid item grades | Uncommon / Rare / Legendary · 1 | Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Hands, Ring, Necklace, Seal | Registered roll; no per-affix cap |
| `CON` | CON | flat | 1–2 | 3–4 | All valid item grades | Uncommon / Rare / Legendary · 1 | Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Head, Chest, Legs, Ring, Necklace, Seal | Registered roll; no per-affix cap |
| `DEX` | DEX | flat | 1–2 | 3–4 | All valid item grades | Uncommon / Rare / Legendary · 1 | Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Hands, Ring, Necklace, Seal | Registered roll; no per-affix cap |
| `AGI` | AGI | flat | 1–2 | 3–4 | All valid item grades | Uncommon / Rare / Legendary · 1 | Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Legs, Feet, Ring, Necklace, Seal | Registered roll; no per-affix cap |
| `INT` | INT | flat | 1–2 | 3–4 | All valid item grades | Uncommon / Rare / Legendary · 1 | Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Head, Ring, Necklace, Seal, off-hand focus | Registered roll; no per-affix cap |

## HP, Mana and Stamina

| ID | Display / effect | Unit | Normal roll | Legendary standout | Grade eligibility | Ordinary rarities / weight | Ordinary slots/types | Set enchant slots/types | Downstream cap / status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `health` | Max HP | flat | 3–8 | 9–16 | All valid item grades | Uncommon / Rare / Legendary · 4 | off-hand focus, off-hand guard, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Chest, Ring, Necklace | Registered roll; no per-affix cap |
| `mana` | Max MP | flat | 2–5 | 6–10 | All valid item grades | Uncommon / Rare / Legendary · 3 | off-hand focus, off-hand guard, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Head, Ring, Necklace, off-hand focus | Registered roll; no per-affix cap |
| `stamina` | Maximum stamina | flat | 2–5 | — | All valid item grades | — | — | Legs, Ring, Necklace | Registered roll; no per-affix cap |

## Regeneration

| ID | Display / effect | Unit | Normal roll | Legendary standout | Grade eligibility | Ordinary rarities / weight | Ordinary slots/types | Set enchant slots/types | Downstream cap / status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hpRegen` | HP regeneration / s | flat | 1–2 | — | All valid item grades | — | — | Chest, Ring, Necklace | Registered roll; no per-affix cap |
| `mpRegen` | MP regeneration / s | flat | 1–2 | — | All valid item grades | — | — | Ring, Necklace, off-hand focus | Registered roll; no per-affix cap |
| `stRegen` | Stamina regeneration | percent | 2–5 | — | All valid item grades | — | — | Feet, Ring, Necklace | Registered roll; no per-affix cap |

## Elemental damage

| ID | Display / effect | Unit | Normal roll | Legendary standout | Grade eligibility | Ordinary rarities / weight | Ordinary slots/types | Set enchant slots/types | Downstream cap / status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `fire` | fire damage | flat | 1–2 | 3–4 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon, ranged weapon, magic weapon | Seal, melee weapon, magic weapon, off-hand focus | Registered roll; no per-affix cap |
| `earth` | earth damage | flat | 1–2 | 3–4 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon, ranged weapon, magic weapon | Seal, melee weapon, magic weapon, off-hand focus | Registered roll; no per-affix cap |
| `electric` | electric damage | flat | 1–2 | 3–4 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon, ranged weapon, magic weapon | Seal, melee weapon, magic weapon, off-hand focus | Registered roll; no per-affix cap |
| `wind` | wind damage | flat | 1–2 | 3–4 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon, ranged weapon, magic weapon | Seal, melee weapon, magic weapon, off-hand focus | Registered roll; no per-affix cap |
| `ice` | ice damage | flat | 1–2 | 3–4 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon, ranged weapon, magic weapon | Seal, melee weapon, magic weapon, off-hand focus | Registered roll; no per-affix cap |
| `water` | water damage | flat | 1–2 | 3–4 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon, ranged weapon, magic weapon | Seal, melee weapon, magic weapon, off-hand focus | Registered roll; no per-affix cap |

## Elemental resistance

| ID | Display / effect | Unit | Normal roll | Legendary standout | Grade eligibility | Ordinary rarities / weight | Ordinary slots/types | Set enchant slots/types | Downstream cap / status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `fireRes` | fire resistance | percent | 2–4 | 5–8 | All valid item grades | Uncommon / Rare / Legendary · 3 | off-hand focus, off-hand guard, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Head, Chest, Ring, Necklace, Seal | Registered roll; no per-affix cap |
| `earthRes` | earth resistance | percent | 2–4 | 5–8 | All valid item grades | Uncommon / Rare / Legendary · 3 | off-hand focus, off-hand guard, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Head, Chest, Ring, Necklace, Seal | Registered roll; no per-affix cap |
| `electricRes` | electric resistance | percent | 2–4 | 5–8 | All valid item grades | Uncommon / Rare / Legendary · 3 | off-hand focus, off-hand guard, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Head, Chest, Ring, Necklace, Seal | Registered roll; no per-affix cap |
| `windRes` | wind resistance | percent | 2–4 | 5–8 | All valid item grades | Uncommon / Rare / Legendary · 3 | off-hand focus, off-hand guard, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Head, Chest, Ring, Necklace, Seal | Registered roll; no per-affix cap |
| `iceRes` | ice resistance | percent | 2–4 | 5–8 | All valid item grades | Uncommon / Rare / Legendary · 3 | off-hand focus, off-hand guard, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Head, Chest, Ring, Necklace, Seal | Registered roll; no per-affix cap |
| `waterRes` | water resistance | percent | 2–4 | 5–8 | All valid item grades | Uncommon / Rare / Legendary · 3 | off-hand focus, off-hand guard, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Head, Chest, Ring, Necklace, Seal | Registered roll; no per-affix cap |

## Status-related

| ID | Display / effect | Unit | Normal roll | Legendary standout | Grade eligibility | Ordinary rarities / weight | Ordinary slots/types | Set enchant slots/types | Downstream cap / status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `buildup` | Status buildup | percent | 1–3 | 4–6 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon, ranged weapon, magic weapon | melee weapon, magic weapon, ranged weapon | Registered roll; no per-affix cap |

## Speed and movement

| ID | Display / effect | Unit | Normal roll | Legendary standout | Grade eligibility | Ordinary rarities / weight | Ordinary slots/types | Set enchant slots/types | Downstream cap / status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `velocity` | Projectile speed | percent | 2–5 | 6–10 | All valid item grades | Uncommon / Rare / Legendary · 1 | ranged weapon, magic weapon, off-hand quiver | ranged weapon, off-hand quiver | Registered roll; no per-affix cap |
| `speed` | Attack speed | percent | 1–3 | 4–6 | All valid item grades | Uncommon / Rare / Legendary · 1 | melee weapon, ranged weapon, magic weapon, off-hand quiver, Head, Chest, Legs, Feet, Hands, Ring, Necklace, Seal | Hands, Ring, Necklace, melee weapon | Registered roll; no per-affix cap |
| `move` | Movement speed | percent | 1–3 | — | All valid item grades | — | — | Feet | 0.5–1.5× derived movement |
| `draw` | Draw speed | percent | 2–5 | — | All valid item grades | — | — | ranged weapon | Registered roll; no per-affix cap |
| `cast` | Cast speed | percent | 2–5 | — | All valid item grades | — | — | magic weapon | Registered roll; no per-affix cap |

## Weight and durability

No registered random weight or durability property. Weight and wear can change through Traits, material, rarity and equipment selection.

## Utility and other

| ID | Display / effect | Unit | Normal roll | Legendary standout | Grade eligibility | Ordinary rarities / weight | Ordinary slots/types | Set enchant slots/types | Downstream cap / status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `manaSaving` | Mana cost reduction | percent | 2–5 | — | All valid item grades | — | — | magic weapon | Registered roll; no per-affix cap |

## Affix counts by rarity

| Rarity | Ordinary draws | Additional path |
| --- | --- | --- |
| COMMON | 0–0 | — |
| UNCOMMON | 1–2 | — |
| RARE | 3–4 | — |
| LEGENDARY | 5–5 | One of the five is standout |
| RUNES | 0–0 | Creation reserved |
| SET | 0–0 | Two fixed and two random Set enchants |

The registry also defines `reload` for a Set Crossbow enchant pool. No current Set contains a Crossbow and the ordinary rarity pool excludes it, so `reload` is not counted among the 42 generatable IDs. The combat duration modifier remains implemented.

## Eligibility by template

| Ordinary template IDs | Ordinary eligible affix IDs |
| --- | --- |
| `melee_1h`, `hammer`, `mace`, `axe`, `melee_2h`, `great_hammer`, `great_axe`, `spear`, `polearm`, `dagger`, `dual_dagger`, `cestus` | physical, melee, criticalChance, criticalDamage, knockback, speed, buildup, fire, earth, electric, wind, ice, water |
| `bow`, `crossbow`, `shuriken` | physical, ranged, criticalChance, criticalDamage, accuracy, knockback, velocity, speed, buildup, fire, earth, electric, wind, ice, water |
| `wand`, `staff_1h`, `staff` | magic, criticalChance, criticalDamage, knockback, velocity, speed, buildup, fire, earth, electric, wind, ice, water |
| `orb`, `spellbook`, `shield`, `big_shield` | armor, health, mana, fireRes, earthRes, electricRes, windRes, iceRes, waterRes |
| `arrow_quiver`, `bolt_quiver` | physical, ranged, criticalChance, criticalDamage, accuracy, knockback, velocity, speed |
| `Head`, `Chest`, `Legs`, `Feet`, `Hands`, `Ring`, `Necklace`, `Seal` | physical, criticalChance, criticalDamage, knockback, speed, armor, health, mana, STR, CON, DEX, AGI, INT, fireRes, earthRes, electricRes, windRes, iceRes, waterRes |

| Set templates | Set enchant pool |
| --- | --- |
| `set1_Head`, `set2_Head`, `set3_Head`, `set4_Head`, `set5_Head`, `set13_Head`, `set15_Head` | INT, CON, mana, armor, fireRes, earthRes, electricRes, windRes, iceRes, waterRes |
| `set1_Chest`, `set2_Chest`, `set3_Chest`, `set4_Chest`, `set5_Chest`, `set14_Chest`, `set15_Chest` | armor, CON, health, hpRegen, fireRes, earthRes, electricRes, windRes, iceRes, waterRes |
| `set1_Legs`, `set2_Legs`, `set3_Legs`, `set4_Legs`, `set5_Legs`, `set15_Legs` | AGI, CON, stamina, armor, resistPush |
| `set1_Feet`, `set2_Feet`, `set3_Feet`, `set4_Feet`, `set5_Feet`, `set11_Feet`, `set13_Feet` | AGI, move, stRegen, armor |
| `set1_Hands`, `set2_Hands`, `set3_Hands`, `set4_Hands`, `set5_Hands`, `set12_Hands`, `set14_Hands`, `set15_Hands` | STR, DEX, speed, armor |
| `set1_RingA`, `set1_RingB`, `set1_Necklace`, `set2_RingA`, `set2_RingB`, `set2_Necklace`, `set6_RingA`, `set6_RingB`, `set6_Necklace`, `set7_RingA`, `set7_RingB`, `set7_Necklace`, `set11_Ring`, `set12_Necklace`, `set14_Ring`, `set14_Necklace` | STR, DEX, CON, INT, AGI, criticalChance, criticalDamage, physical, magic, speed, armor, health, mana, stamina, hpRegen, mpRegen, stRegen, fireRes, earthRes, electricRes, windRes, iceRes, waterRes |
| `set1_Seal`, `set2_Seal`, `set13_Seal`, `set15_Seal` | STR, DEX, CON, INT, AGI, fire, earth, electric, wind, ice, water, fireRes, earthRes, electricRes, windRes, iceRes, waterRes |
| `set1_melee_1h`, `set8_hammer`, `set12_dagger`, `set13_spear`, `set15_melee_2h` | physical, melee, speed, criticalChance, criticalDamage, knockback, buildup, fire, earth, electric, wind, ice, water |
| `set1_shield`, `set8_big_shield` | armor, guardEfficiency, guardSaving, resistPush |
| `set2_staff_1h`, `set10_wand` | magic, fire, earth, electric, wind, ice, water, cast, manaSaving, criticalChance, criticalDamage, buildup |
| `set2_orb`, `set10_spellbook`, `set14_orb` | magic, INT, mana, mpRegen, fire, earth, electric, wind, ice, water |
| `set9_bow` | ranged, accuracy, velocity, criticalChance, criticalDamage, buildup, draw |
| `set9_arrow_quiver` | accuracy, ranged, velocity |

## Sources

- [src/pixi/equipmentData.ts](../../src/pixi/equipmentData.ts)
- [src/pixi/legend.ts](../../src/pixi/legend.ts)
- [src/pixi/inventory.ts](../../src/pixi/inventory.ts)
- [src/pixi/rules.ts](../../src/pixi/rules.ts)
- [src/pixi/powers.ts](../../src/pixi/powers.ts)
- [src/pixi/enemyPowers.ts](../../src/pixi/enemyPowers.ts)
