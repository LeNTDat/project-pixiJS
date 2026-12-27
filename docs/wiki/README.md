# Game Wiki V1

Reference for the current PixiJS RPG after Phase 3.5. Runtime tables use the shipped registries. Approved design, deferred features and unavailable fields are labeled in their subject pages. “—” means no separate value was registered or the field is inapplicable in that row. Art is linked from existing exports.

## Contents

- [Weapons](weapons.md)
- [Armor](armor.md)
- [Accessories](accessories.md)
- [Seals](seals.md)
- [Off-hand equipment](off-hand.md)
- [Equipment Sets](equipment-sets.md)
- [Rarities](rarities.md)
- [Materials and Grades](materials-grades.md)
- [Random Item Affixes](item-affixes.md)
- [Equipment Traits](legendary-traits.md)
- [Enemy Species](enemies.md)
- [Goblin and Orc Classes](enemy-classes.md)
- [Enemy Skills](enemy-skills.md)
- [Enemy Ranks and Modifiers](enemy-ranks.md)
- [Enemy AI Tiers](enemy-ai.md)
- [Combat Statistics Glossary](combat-statistics.md)

- [Player Resources and EXP](progression.md)
- [Enemy Loot V1](loot.md)
- [Arena Testing Tools](arena-testing.md)

- [Player Equipment Requirements](equipment-requirements.md)

## Coverage

| Registry | Count |
| --- | --- |
| Weapon definitions | 26 |
| Armor definitions | 40 |
| Ring / Necklace definitions | 18 |
| Seal definitions | 6 |
| Off-hand definitions | 12 |
| Equipment Sets | 15 |
| Random affix IDs | 42 |
| Equipment Traits | 79 |
| Species | 4 |
| Slime variants | 10 |
| Shared humanoid classes | 12 |
| Humanoid Skill definitions | 36 |
| Slime skills | 10 |
| Fire Dragon attacks | 6 |

Catalog total: 102 mutually exclusive equipment definitions. Weapon profiles also include the unarmed Fist profile. The 12 classes are shared by Goblin and Orc. 35 of 36 humanoid skills are playable; Taunt is deliberately rejected in the current encounter. Dragon Wing Gust and Roar are documented separately from the six implemented attacks.

## Data and artwork limitations

- Missing catalog icons: none.
- All 30 ordinary armor material/slot cells have dedicated icons. Ordinary Rings, Necklaces and Seals use shared template icons across materials. Enemy images are strips; no single-frame crops or class preview renders were generated.
- Effects without separately registered numerical values and items without lore are identified in the subject tables. Projectile profiles do not expose a fixed reach; natural skill animation metadata supplies cast/contact timing.
- The six planned Dragon class records in the class design exceed the integrated Fire Dragon encounter. No launch or drop path is inferred from metadata.
- The property registry contains 43 IDs. Only 42 can currently roll on catalog gear; the reserved Set Crossbow `reload` pool has no matching piece.
- The Legendary optional-sixth metadata is not used by the runtime ordinary roller. The Set rarity min/max ordinary counts are 0/0, while the separate Set path installs fixed rolls plus two enchant rolls.
- The approved Boulder Slime design describes higher Armor. Its current Level 1 natural Armor is 8, shared with the other Slimes.
- The approved Enemy rank design specifies automatic Modifier counts and one elemental modifier by default. Current runtime accepts a configured list with no general automatic rank roll. See [Enemy ranks](enemy-ranks.md).
- The project artwork repository supplies original animation metadata and editable sources. PixiJS PNGs are the display references.

## Artwork source paths

- [Pixel_art_agent/assets/enemies/slime/animations.json](../../../Pixel_art_agent/assets/enemies/slime/animations.json)
- [Pixel_art_agent/assets/enemies/goblin/animations.json](../../../Pixel_art_agent/assets/enemies/goblin/animations.json)
- [Pixel_art_agent/assets/enemies/orc/animations.json](../../../Pixel_art_agent/assets/enemies/orc/animations.json)
- [Pixel_art_agent/assets/enemies/dragon/animations.json](../../../Pixel_art_agent/assets/enemies/dragon/animations.json)
- [Pixel_art_agent/assets/enemies/skills/telegraphs.aseprite](../../../Pixel_art_agent/assets/enemies/skills/telegraphs.aseprite)
- [Pixel_art_agent enemy collection art specification](../../../Pixel_art_agent/specifications/enemy-collection.md)
- [Pixel_art_agent/AGENTS.md](../../../Pixel_art_agent/AGENTS.md)

## Runtime and QA references

- [Runtime item catalog](../../src/pixi/inventory.ts)
- [Enemy growth data](../../src/assets/enemies/growth.json)
- [Phase 3.5 integration report](../enemies/phase-3.5-final-integration.md)
