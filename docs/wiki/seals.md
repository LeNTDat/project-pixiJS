# Seals

[Wiki index](README.md)

| Item / ID | Category | Level | Fixed stats / properties | Weight | Max durability | Set | Note |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ![Iron Seal](../../src/assets/inventory/item-Seal.png)<br>Iron Seal `Seal` | Accessory; generated rarity | Material band | — | 0.3 | Material × rarity | — | No item-specific lore registered |
| ![Crimson Seal](../../src/assets/inventory/item-set1_Seal.png)<br>Crimson Seal `set1_Seal` | Set | 30 | STR +2, armor +3 | 0.3 | 680 | SOVEREIGN OF THE CRIMSON OATH | No item-specific lore registered |
| ![Astral Seal](../../src/assets/inventory/item-set2_Seal.png)<br>Astral Seal `set2_Seal` | Set | 30 | INT +2, armor +3 | 0.3 | 680 | CELESTIAL ARCHMAGE | No item-specific lore registered |
| ![Tempest Sigil](../../src/assets/inventory/item-set13_Seal.png)<br>Tempest Sigil `set13_Seal` | Set | 16 | AGI +2, mana +5 | 0.3 | 400 | STORM HERALD | No item-specific lore registered |
| ![Dragon Crest](../../src/assets/inventory/item-set15_Seal.png)<br>Dragon Crest `set15_Seal` | Set | 16 | STR +2, mana +5 | 0.3 | 400 | DRAGON'S WRATH | No item-specific lore registered |

Seal Set enchants come from the dedicated Seal pool. See [affixes](item-affixes.md).

## Aura categories

| Category | Availability |
| --- | --- |
| Recovery | Wooden Seal grants +10% Mana regeneration and +10% Stamina regeneration |
| Offensive | Approved category; no new numeric effects in this update |
| Guardian | Barrier trigger, capacity, duration, cooldown and absorption supported; no new live balance values |
| Elemental | Approved category; existing Set properties retain their definitions |
| Support | Approved category; no new definitions |
| Resonance | Locked pending the Player Skill System; distinct from Set Hidden Resonance |

![Wooden Seal](../../src/assets/inventory/item-wooden_seal.png)

**Wooden Seal** (`wooden_seal`) is Common, level 1. New characters start with it equipped. Its recovery aura is passive and does not add a barrier, attack or combat visual. Existing equipped Seals are preserved.

## Ordinary Seal artwork by material

| Wood | Iron | Steel | Platinum | Mithril | Orichalcum | Adamantite |
| --- | --- | --- | --- | --- | --- | --- |
| ![Seal](../../src/assets/inventory/item-wooden_seal.png) | ![Seal](../../src/assets/inventory/item-Seal.png) | ![Seal](../../src/assets/inventory/item-steel-Seal.png) | ![Seal](../../src/assets/inventory/item-platinum-Seal.png) | ![Seal](../../src/assets/inventory/item-mithril-Seal.png) | ![Seal](../../src/assets/inventory/item-orichalcum-Seal.png) | ![Seal](../../src/assets/inventory/item-adamantite-Seal.png) |

Materials use the existing ordinary Seal definition and stats. Iron keeps the approved original icon.

## Sources

- [src/pixi/seals.ts](../../src/pixi/seals.ts)

- [src/pixi/inventory.ts](../../src/pixi/inventory.ts)
- [src/pixi/content.ts](../../src/pixi/content.ts)
- [src/pixi/legend.ts](../../src/pixi/legend.ts)
- [src/pixi/equipmentData.ts](../../src/pixi/equipmentData.ts)
