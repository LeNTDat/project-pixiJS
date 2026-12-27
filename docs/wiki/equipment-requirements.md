# Player Equipment Requirements

[Wiki index](README.md)

Player equipping checks Required Level, natural or permanently configured attributes, slot rules, and existing main/off-hand compatibility. Grade and rarity add no requirements. A Set piece inherits the requirements of its base item. Temporary effects and equipment bonuses are excluded from qualification.

| Item | Primary requirement at Iron | Secondary requirement |
| --- | --- | --- |
| Dark steel sword (`melee_1h`) | STR 10 | DEX 8 |
| Dagger (`dagger`) | DEX 10 | AGI 10 |
| Hammer (`hammer`) | STR 12 | — |
| Mace (`mace`) | STR 12 | DEX 8 |
| Axe (`axe`) | STR 12 | DEX 8 |
| Cestus (`cestus`) | STR 10 | AGI 10 |
| Dual Dagger (`dual_dagger`) | DEX 12 | AGI 12 |
| Greatsword (`melee_2h`) | STR 16 | DEX 10 |
| Great Hammer (`great_hammer`) | STR 18 | — |
| Great Axe (`great_axe`) | STR 16 | DEX 10 |
| Spear (`spear`) | STR 10 | DEX 12 |
| Polearm (`polearm`) | STR 14 | DEX 12 |
| Bow (`bow`) | DEX 12 | AGI 10 |
| Crossbow (`crossbow`) | DEX 12 | STR 10 |
| Shuriken (`shuriken`) | DEX 10 | AGI 12 |
| Wand (`wand`) | INT 10 | — |
| Staff 1H (`staff_1h`) | INT 12 | — |
| Staff 2H (`staff`) | INT 16 | — |
| Shield (`shield`) | STR 10 | — |
| Big Shield (`big_shield`) | STR 16 | — |
| Orb (`orb`) | INT 12 | — |
| Spellbook (`spellbook`) | INT 14 | — |
| Iron Head (`Head`) | CON 10 | — |
| Iron Chest (`Chest`) | CON 12 | STR 10 |
| Iron Legs (`Legs`) | CON 10 | STR 10 |
| Iron Feet (`Feet`) | CON 10 | — |
| Iron Hands (`Hands`) | CON 10 | — |

Quivers still need the matching weapon. Unarmed Fist, quivers, ordinary rings, necklaces and Seals have no added attribute requirement. No item-specific exceptions were added.

| Material | Add to primary only |
| --- | --- |
| Wood | 0 |
| Iron | 0 |
| Steel | 2 |
| Platinum | 4 |
| Mithril | 6 |
| Orichalcum | 8 |
| Adamantite | 10 |

Iron Great Sword requires STR 16 and DEX 10. Steel raises STR to 18 while DEX remains 10. Crossbow and Shuriken use DEX as their primary attribute. Armor uses CON, while magical weapons use INT.

## Save migration and Enemy policy

If an already equipped item becomes invalid, a free backpack slot receives it. If the backpack is full it stays parked in the equipment slot with usage and worn bonuses disabled. The player keeps the same instance and can move it out once space is free or restore the qualifying attributes. Enemy eligibility continues to follow the prior runtime policy. See the [seeded Enemy compatibility audit](../enemies/player-attribute-requirements-audit.md).

## Sources

- [Requirement registry](../../src/pixi/itemRequirements.ts)
- [Inventory validation](../../src/pixi/inventory.ts)
- [Save and Character Setup](../../src/stores/storeData.ts)
