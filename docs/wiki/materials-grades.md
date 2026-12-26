# Materials and Grades

[Wiki index](README.md)

| Material | Valid Grades | Required-level band | Base durability | Existing concept |
| --- | --- | --- | --- | --- |
| Iron | E, D, C | 1–10 | 100 | Basic forged-metal palette |
| Steel | C, B | 8–18 | 150 | Upgraded steel palette |
| Platinum | B, A | 16–26 | 200 | Bright platinum palette |
| Mithril | A, A+ | 24–32 | 260 | Blue/cyan magical-metal palette |
| Orichalcum | A+, S | 30–38 | 340 | Warm orange/gold palette |
| Adamantite | S+ | 40–40 | 450 | Purple high-tier palette |

| Grade | Base-stat multiplier |
| --- | --- |
| E | 0.8 |
| D | 0.9 |
| C | 1 |
| B | 1.15 |
| A | 1.3 |
| A+ | 1.45 |
| S | 1.65 |
| S+ | 1.9 |

| Ordinary material templates | IDs shared by all valid materials |
| --- | --- |
| Main hand | `melee_1h`, `hammer`, `mace`, `axe`, `melee_2h`, `great_hammer`, `great_axe`, `spear`, `polearm`, `dagger`, `dual_dagger`, `cestus`, `bow`, `crossbow`, `wand`, `staff_1h`, `staff`, `shuriken` |
| Off-hand | `orb`, `spellbook`, `shield`, `big_shield`, `arrow_quiver`, `bolt_quiver` |
| Head | `Head` |
| Chest | `Chest` |
| Legs | `Legs` |
| Feet | `Feet` |
| Hands | `Hands` |
| Ring | `Ring` |
| Necklace | `Necklace` |
| Seal | `Seal` |

Item creation uses the highest valid grade unless given an explicit grade; Enemy rolls one grade from the material range. Fixed Set instances use the lowest grade for their assigned material. Base weapon damage and worn base Armor are scaled; listed weapon duration, push and carry weight remain profile/runtime values. Durability uses material durability × rarity life, independently of grade. See [armor](armor.md) for material art and [equipment sets](equipment-sets.md) for named templates.

The [Enemy equipment design](../enemies/enemy-equipment-generation.md) has separate encounter level bands that weight material selection. Those bands select materials. The required-level bands in the table above constrain the resulting item.

## Comparison with earlier notes

The approved Enemy equipment-generation report matches all registered Grades and required-level bands. The artwork coverage table describes 32 ordinary templates across 12 allowed material/grade combinations. That is a cross product over equipment instances, not 384 separate definitions. Set tier defaults in the equipment progress report match the current instance creator.

## Sources

- [src/pixi/equipmentData.ts](../../src/pixi/equipmentData.ts)
- [src/pixi/inventory.ts](../../src/pixi/inventory.ts)
- [src/pixi/enemyEquipment.ts](../../src/pixi/enemyEquipment.ts)
- [docs/materials/coverage.md](../../docs/materials/coverage.md)
- [docs/equipment-progress.md](../../docs/equipment-progress.md)
- [docs/enemies/enemy-equipment-generation.md](../../docs/enemies/enemy-equipment-generation.md)
