# Off-hand equipment

[Wiki index](README.md) · [Player equipment requirements](equipment-requirements.md)

A two-handed main-hand item blocks ordinary off-hand equipment. A compatible quiver is the explicit exception. A quiver requires the matching main-hand base key. Non-quiver guards and foci support one-handed main-hand gear or an empty main hand. Enemy generation applies additional class rules. Player Perfect Block window defaults to 150 ms with a 500 ms lockout. Perfect Block prevents damage when the timing and facing checks pass. Guard reduction scales with grade and guard affixes; Player reduction per channel caps at 95%. Ordinary shield guarding also consumes available Stamina in proportion to prevented damage. See [combat statistics](combat-statistics.md) and [Enemy AI](enemy-ai.md).

The tables reflect the refined Shield, Big Shield and Spellbook artwork. Orb and ammunition artwork retain their prior versions. Equipped artwork keeps the existing modular grips, body size and rear quiver mounts.

## Off-hand icons by material

Ordinary off-hand equipment shares the same Item ID across the six materials. Named Set pieces retain their own icons in the stats table.

| Off-hand | Iron | Steel | Platinum | Mithril | Orichalcum | Adamantite |
| --- | --- | --- | --- | --- | --- | --- |
| Orb<br>`orb` | ![Iron Orb](../../src/assets/inventory/item-iron-orb.png) | ![Steel Orb](../../src/assets/inventory/item-steel-orb.png) | ![Platinum Orb](../../src/assets/inventory/item-platinum-orb.png) | ![Mithril Orb](../../src/assets/inventory/item-mithril-orb.png) | ![Orichalcum Orb](../../src/assets/inventory/item-orichalcum-orb.png) | ![Adamantite Orb](../../src/assets/inventory/item-adamantite-orb.png) |
| Spellbook<br>`spellbook` | ![Iron Spellbook](../../src/assets/inventory/item-iron-spellbook.png) | ![Steel Spellbook](../../src/assets/inventory/item-steel-spellbook.png) | ![Platinum Spellbook](../../src/assets/inventory/item-platinum-spellbook.png) | ![Mithril Spellbook](../../src/assets/inventory/item-mithril-spellbook.png) | ![Orichalcum Spellbook](../../src/assets/inventory/item-orichalcum-spellbook.png) | ![Adamantite Spellbook](../../src/assets/inventory/item-adamantite-spellbook.png) |
| Shield<br>`shield` | ![Iron Shield](../../src/assets/inventory/item-iron-shield.png) | ![Steel Shield](../../src/assets/inventory/item-steel-shield.png) | ![Platinum Shield](../../src/assets/inventory/item-platinum-shield.png) | ![Mithril Shield](../../src/assets/inventory/item-mithril-shield.png) | ![Orichalcum Shield](../../src/assets/inventory/item-orichalcum-shield.png) | ![Adamantite Shield](../../src/assets/inventory/item-adamantite-shield.png) |
| Big Shield<br>`big_shield` | ![Iron Big Shield](../../src/assets/inventory/item-iron-big_shield.png) | ![Steel Big Shield](../../src/assets/inventory/item-steel-big_shield.png) | ![Platinum Big Shield](../../src/assets/inventory/item-platinum-big_shield.png) | ![Mithril Big Shield](../../src/assets/inventory/item-mithril-big_shield.png) | ![Orichalcum Big Shield](../../src/assets/inventory/item-orichalcum-big_shield.png) | ![Adamantite Big Shield](../../src/assets/inventory/item-adamantite-big_shield.png) |
| Arrow Quiver<br>`arrow_quiver` | ![Iron Arrow Quiver](../../src/assets/inventory/item-iron-arrow_quiver.png) | ![Steel Arrow Quiver](../../src/assets/inventory/item-steel-arrow_quiver.png) | ![Platinum Arrow Quiver](../../src/assets/inventory/item-platinum-arrow_quiver.png) | ![Mithril Arrow Quiver](../../src/assets/inventory/item-mithril-arrow_quiver.png) | ![Orichalcum Arrow Quiver](../../src/assets/inventory/item-orichalcum-arrow_quiver.png) | ![Adamantite Arrow Quiver](../../src/assets/inventory/item-adamantite-arrow_quiver.png) |
| Bolt Quiver<br>`bolt_quiver` | ![Iron Bolt Quiver](../../src/assets/inventory/item-iron-bolt_quiver.png) | ![Steel Bolt Quiver](../../src/assets/inventory/item-steel-bolt_quiver.png) | ![Platinum Bolt Quiver](../../src/assets/inventory/item-platinum-bolt_quiver.png) | ![Mithril Bolt Quiver](../../src/assets/inventory/item-mithril-bolt_quiver.png) | ![Orichalcum Bolt Quiver](../../src/assets/inventory/item-orichalcum-bolt_quiver.png) | ![Adamantite Bolt Quiver](../../src/assets/inventory/item-adamantite-bolt_quiver.png) |

## Off-hand stats and compatibility

| Item / ID | Material / Grade | Level | Guard / ammunition stats | Fixed affixes | Weight | Max durability | Compatibility | Set |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ![Orb](../../src/assets/inventory/item-orb.png)<br>Orb `orb` | Any registered material / valid grade | Material band | Physical 15%, elemental 40% reduction; arc 360°; magic +8, MP +10, push resist +0, guard move ×0.9 | — | 0.5 | Material × rarity | One-handed / none | — |
| ![Spellbook](../../src/assets/inventory/item-spellbook.png)<br>Spellbook `spellbook` | Any registered material / valid grade | Material band | Physical 35%, elemental 70% reduction; arc 360°; magic +3, MP +20, push resist +5, guard move ×0.7 | — | 1.5 | Material × rarity | One-handed / none | — |
| ![Shield](../../src/assets/inventory/item-shield.png)<br>Shield `shield` | Any registered material / valid grade | Material band | Physical 70%, elemental 35% reduction; arc 120°; magic +0, MP +0, push resist +15, guard move ×0.7 | — | 5 | Material × rarity | One-handed / none | — |
| ![Big Shield](../../src/assets/inventory/item-big_shield.png)<br>Big Shield `big_shield` | Any registered material / valid grade | Material band | Physical 85%, elemental 50% reduction; arc 160°; magic +0, MP +0, push resist +35, guard move ×0.4 | — | 9 | Material × rarity | One-handed / none | — |
| ![Arrow Quiver](../../src/assets/inventory/item-arrow_quiver.png)<br>Arrow Quiver `arrow_quiver` | Any registered material / valid grade | Material band | Ammunition for bow | — | 1 | Material × rarity | bow | — |
| ![Bolt Quiver](../../src/assets/inventory/item-bolt_quiver.png)<br>Bolt Quiver `bolt_quiver` | Any registered material / valid grade | Material band | Ammunition for crossbow | — | 1.5 | Material × rarity | crossbow | — |
| ![Crimson Aegis](../../src/assets/inventory/item-set1_shield.png)<br>Crimson Aegis `set1_shield` | Orichalcum A+ | 30 | Physical 70%, elemental 35% reduction; arc 120°; magic +0, MP +0, push resist +15, guard move ×0.7 | armor +4, health +5 | 5 | 680 | One-handed / none | SOVEREIGN OF THE CRIMSON OATH |
| ![Astral Globe](../../src/assets/inventory/item-set2_orb.png)<br>Astral Globe `set2_orb` | Orichalcum A+ | 30 | Physical 15%, elemental 40% reduction; arc 360°; magic +8, MP +10, push resist +0, guard move ×0.9 | armor +4, mana +5 | 0.5 | 680 | One-handed / none | CELESTIAL ARCHMAGE |
| ![Solar Bulwark](../../src/assets/inventory/item-set8_big_shield.png)<br>Solar Bulwark `set8_big_shield` | Platinum B | 16 | Physical 85%, elemental 50% reduction; arc 160°; magic +0, MP +0, push resist +35, guard move ×0.4 | armor +4, mana +5 | 9 | 400 | One-handed / none | SUNBREAKER |
| ![Lunar Quiver](../../src/assets/inventory/item-set9_arrow_quiver.png)<br>Lunar Quiver `set9_arrow_quiver` | Platinum B | 16 | Ammunition for bow | velocity +5, accuracy +3 | 1 | 400 | bow | MOON HUNTER |
| ![Forbidden Codex](../../src/assets/inventory/item-set10_spellbook.png)<br>Forbidden Codex `set10_spellbook` | Platinum B | 16 | Physical 35%, elemental 70% reduction; arc 360°; magic +3, MP +20, push resist +5, guard move ×0.7 | armor +4, mana +5 | 1.5 | 400 | One-handed / none | FORBIDDEN SCRIPTURE |
| ![Frost Focus](../../src/assets/inventory/item-set14_orb.png)<br>Frost Focus `set14_orb` | Platinum B | 16 | Physical 15%, elemental 40% reduction; arc 360°; magic +8, MP +10, push resist +0, guard move ×0.9 | armor +4, mana +5 | 0.5 | 400 | One-handed / none | WINTER'S EMBRACE |

## Sources

- [src/pixi/arsenal.ts](../../src/pixi/arsenal.ts)
- [src/pixi/inventory.ts](../../src/pixi/inventory.ts)
- [src/pixi/equipmentData.ts](../../src/pixi/equipmentData.ts)
- [src/pixi/rules.ts](../../src/pixi/rules.ts)
- [src/pixi/balance.ts](../../src/pixi/balance.ts)
- [src/pixi/encounter.ts](../../src/pixi/encounter.ts)
- [src/pixi/enemyEquipment.ts](../../src/pixi/enemyEquipment.ts)
