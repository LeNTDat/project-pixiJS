# Weapons

[Wiki index](README.md) · [Player equipment requirements](equipment-requirements.md)

Base values are the registered profile before attributes, Grade, off-hand, Set bonuses and rolled modifiers. Range is the configured melee reach in logical px. Projectile profiles have reach 0 and use movement and lifetime instead of a fixed maximum range. Crit entries are item contributions in percentage points. The profile base is a physical channel for ordinary melee and ranged hits and the spell channel for magic; elemental conversions and additional channels depend on the combat context. Stamina below describes the Player baseline or authored combo; Enemy pressure and skill costs are separate. See [materials and grades](materials-grades.md).

## Weapon icons by material

Ordinary weapon definitions share the same Item ID across the six materials. These are existing inventory icons. Named Set weapons use their own icons in the stat tables below. Iron Greatsword uses the existing unprefixed inventory icon.

### Melee

| Weapon | Iron | Steel | Platinum | Mithril | Orichalcum | Adamantite |
| --- | --- | --- | --- | --- | --- | --- |
| Dark steel sword <br>`melee_1h` | ![Iron Dark steel sword](../../src/assets/inventory/item-iron-melee_1h.png) | ![Steel Dark steel sword](../../src/assets/inventory/item-steel-melee_1h.png) | ![Platinum Dark steel sword](../../src/assets/inventory/item-platinum-melee_1h.png) | ![Mithril Dark steel sword](../../src/assets/inventory/item-mithril-melee_1h.png) | ![Orichalcum Dark steel sword](../../src/assets/inventory/item-orichalcum-melee_1h.png) | ![Adamantite Dark steel sword](../../src/assets/inventory/item-adamantite-melee_1h.png) |
| Hammer <br>`hammer` | ![Iron Hammer](../../src/assets/inventory/item-iron-hammer.png) | ![Steel Hammer](../../src/assets/inventory/item-steel-hammer.png) | ![Platinum Hammer](../../src/assets/inventory/item-platinum-hammer.png) | ![Mithril Hammer](../../src/assets/inventory/item-mithril-hammer.png) | ![Orichalcum Hammer](../../src/assets/inventory/item-orichalcum-hammer.png) | ![Adamantite Hammer](../../src/assets/inventory/item-adamantite-hammer.png) |
| Mace <br>`mace` | ![Iron Mace](../../src/assets/inventory/item-iron-mace.png) | ![Steel Mace](../../src/assets/inventory/item-steel-mace.png) | ![Platinum Mace](../../src/assets/inventory/item-platinum-mace.png) | ![Mithril Mace](../../src/assets/inventory/item-mithril-mace.png) | ![Orichalcum Mace](../../src/assets/inventory/item-orichalcum-mace.png) | ![Adamantite Mace](../../src/assets/inventory/item-adamantite-mace.png) |
| Axe <br>`axe` | ![Iron Axe](../../src/assets/inventory/item-iron-axe.png) | ![Steel Axe](../../src/assets/inventory/item-steel-axe.png) | ![Platinum Axe](../../src/assets/inventory/item-platinum-axe.png) | ![Mithril Axe](../../src/assets/inventory/item-mithril-axe.png) | ![Orichalcum Axe](../../src/assets/inventory/item-orichalcum-axe.png) | ![Adamantite Axe](../../src/assets/inventory/item-adamantite-axe.png) |
| Greatsword <br>`melee_2h` | ![Iron Greatsword](../../src/assets/inventory/item-melee_2h.png) | ![Steel Greatsword](../../src/assets/inventory/item-steel-melee_2h.png) | ![Platinum Greatsword](../../src/assets/inventory/item-platinum-melee_2h.png) | ![Mithril Greatsword](../../src/assets/inventory/item-mithril-melee_2h.png) | ![Orichalcum Greatsword](../../src/assets/inventory/item-orichalcum-melee_2h.png) | ![Adamantite Greatsword](../../src/assets/inventory/item-adamantite-melee_2h.png) |
| Great Hammer <br>`great_hammer` | ![Iron Great Hammer](../../src/assets/inventory/item-iron-great_hammer.png) | ![Steel Great Hammer](../../src/assets/inventory/item-steel-great_hammer.png) | ![Platinum Great Hammer](../../src/assets/inventory/item-platinum-great_hammer.png) | ![Mithril Great Hammer](../../src/assets/inventory/item-mithril-great_hammer.png) | ![Orichalcum Great Hammer](../../src/assets/inventory/item-orichalcum-great_hammer.png) | ![Adamantite Great Hammer](../../src/assets/inventory/item-adamantite-great_hammer.png) |
| Great Axe <br>`great_axe` | ![Iron Great Axe](../../src/assets/inventory/item-iron-great_axe.png) | ![Steel Great Axe](../../src/assets/inventory/item-steel-great_axe.png) | ![Platinum Great Axe](../../src/assets/inventory/item-platinum-great_axe.png) | ![Mithril Great Axe](../../src/assets/inventory/item-mithril-great_axe.png) | ![Orichalcum Great Axe](../../src/assets/inventory/item-orichalcum-great_axe.png) | ![Adamantite Great Axe](../../src/assets/inventory/item-adamantite-great_axe.png) |
| Spear <br>`spear` | ![Iron Spear](../../src/assets/inventory/item-iron-spear.png) | ![Steel Spear](../../src/assets/inventory/item-steel-spear.png) | ![Platinum Spear](../../src/assets/inventory/item-platinum-spear.png) | ![Mithril Spear](../../src/assets/inventory/item-mithril-spear.png) | ![Orichalcum Spear](../../src/assets/inventory/item-orichalcum-spear.png) | ![Adamantite Spear](../../src/assets/inventory/item-adamantite-spear.png) |
| Polearm <br>`polearm` | ![Iron Polearm](../../src/assets/inventory/item-iron-polearm.png) | ![Steel Polearm](../../src/assets/inventory/item-steel-polearm.png) | ![Platinum Polearm](../../src/assets/inventory/item-platinum-polearm.png) | ![Mithril Polearm](../../src/assets/inventory/item-mithril-polearm.png) | ![Orichalcum Polearm](../../src/assets/inventory/item-orichalcum-polearm.png) | ![Adamantite Polearm](../../src/assets/inventory/item-adamantite-polearm.png) |
| Dagger <br>`dagger` | ![Iron Dagger](../../src/assets/inventory/item-iron-dagger.png) | ![Steel Dagger](../../src/assets/inventory/item-steel-dagger.png) | ![Platinum Dagger](../../src/assets/inventory/item-platinum-dagger.png) | ![Mithril Dagger](../../src/assets/inventory/item-mithril-dagger.png) | ![Orichalcum Dagger](../../src/assets/inventory/item-orichalcum-dagger.png) | ![Adamantite Dagger](../../src/assets/inventory/item-adamantite-dagger.png) |
| Dual Dagger <br>`dual_dagger` | ![Iron Dual Dagger](../../src/assets/inventory/item-iron-dual_dagger.png) | ![Steel Dual Dagger](../../src/assets/inventory/item-steel-dual_dagger.png) | ![Platinum Dual Dagger](../../src/assets/inventory/item-platinum-dual_dagger.png) | ![Mithril Dual Dagger](../../src/assets/inventory/item-mithril-dual_dagger.png) | ![Orichalcum Dual Dagger](../../src/assets/inventory/item-orichalcum-dual_dagger.png) | ![Adamantite Dual Dagger](../../src/assets/inventory/item-adamantite-dual_dagger.png) |
| Cestus <br>`cestus` | ![Iron Cestus](../../src/assets/inventory/item-iron-cestus.png) | ![Steel Cestus](../../src/assets/inventory/item-steel-cestus.png) | ![Platinum Cestus](../../src/assets/inventory/item-platinum-cestus.png) | ![Mithril Cestus](../../src/assets/inventory/item-mithril-cestus.png) | ![Orichalcum Cestus](../../src/assets/inventory/item-orichalcum-cestus.png) | ![Adamantite Cestus](../../src/assets/inventory/item-adamantite-cestus.png) |

### Ranged and throwing

| Weapon | Iron | Steel | Platinum | Mithril | Orichalcum | Adamantite |
| --- | --- | --- | --- | --- | --- | --- |
| Bow <br>`bow` | ![Iron Bow](../../src/assets/inventory/item-iron-bow.png) | ![Steel Bow](../../src/assets/inventory/item-steel-bow.png) | ![Platinum Bow](../../src/assets/inventory/item-platinum-bow.png) | ![Mithril Bow](../../src/assets/inventory/item-mithril-bow.png) | ![Orichalcum Bow](../../src/assets/inventory/item-orichalcum-bow.png) | ![Adamantite Bow](../../src/assets/inventory/item-adamantite-bow.png) |
| Crossbow <br>`crossbow` | ![Iron Crossbow](../../src/assets/inventory/item-iron-crossbow.png) | ![Steel Crossbow](../../src/assets/inventory/item-steel-crossbow.png) | ![Platinum Crossbow](../../src/assets/inventory/item-platinum-crossbow.png) | ![Mithril Crossbow](../../src/assets/inventory/item-mithril-crossbow.png) | ![Orichalcum Crossbow](../../src/assets/inventory/item-orichalcum-crossbow.png) | ![Adamantite Crossbow](../../src/assets/inventory/item-adamantite-crossbow.png) |
| Shuriken <br>`shuriken` | ![Iron Shuriken](../../src/assets/inventory/item-iron-shuriken.png) | ![Steel Shuriken](../../src/assets/inventory/item-steel-shuriken.png) | ![Platinum Shuriken](../../src/assets/inventory/item-platinum-shuriken.png) | ![Mithril Shuriken](../../src/assets/inventory/item-mithril-shuriken.png) | ![Orichalcum Shuriken](../../src/assets/inventory/item-orichalcum-shuriken.png) | ![Adamantite Shuriken](../../src/assets/inventory/item-adamantite-shuriken.png) |

### Magical

| Weapon | Iron | Steel | Platinum | Mithril | Orichalcum | Adamantite |
| --- | --- | --- | --- | --- | --- | --- |
| Wand <br>`wand` | ![Iron Wand](../../src/assets/inventory/item-iron-wand.png) | ![Steel Wand](../../src/assets/inventory/item-steel-wand.png) | ![Platinum Wand](../../src/assets/inventory/item-platinum-wand.png) | ![Mithril Wand](../../src/assets/inventory/item-mithril-wand.png) | ![Orichalcum Wand](../../src/assets/inventory/item-orichalcum-wand.png) | ![Adamantite Wand](../../src/assets/inventory/item-adamantite-wand.png) |
| Staff 1H <br>`staff_1h` | ![Iron Staff 1H](../../src/assets/inventory/item-iron-staff_1h.png) | ![Steel Staff 1H](../../src/assets/inventory/item-steel-staff_1h.png) | ![Platinum Staff 1H](../../src/assets/inventory/item-platinum-staff_1h.png) | ![Mithril Staff 1H](../../src/assets/inventory/item-mithril-staff_1h.png) | ![Orichalcum Staff 1H](../../src/assets/inventory/item-orichalcum-staff_1h.png) | ![Adamantite Staff 1H](../../src/assets/inventory/item-adamantite-staff_1h.png) |
| Staff 2H <br>`staff` | ![Iron Staff 2H](../../src/assets/inventory/item-iron-staff.png) | ![Steel Staff 2H](../../src/assets/inventory/item-steel-staff.png) | ![Platinum Staff 2H](../../src/assets/inventory/item-platinum-staff.png) | ![Mithril Staff 2H](../../src/assets/inventory/item-mithril-staff.png) | ![Orichalcum Staff 2H](../../src/assets/inventory/item-orichalcum-staff.png) | ![Adamantite Staff 2H](../../src/assets/inventory/item-adamantite-staff.png) |

## Melee

| Image / weapon / ID | Subtype | Material / Grade | Rarity | Level | Physical base | Elemental base / default channel | Reach | Profile / default duration (ms) | Crit / crit damage (pp) | Push | Weight | Max durability | Stamina | Off-hand |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ![Dagger](../../src/assets/inventory/item-dagger.png)<br>Dagger `dagger` | Close combat | Any registered material / valid grade | Generated | Material band | 6 | No fixed element | 35.7 | 814.815 / 814.815 | 15 / +40 | 2 | 1 | Material × rarity | 5 | Non-ammunition guards/foci |
| ![Dual Dagger](../../src/assets/inventory/item-dual_dagger.png)<br>Dual Dagger `dual_dagger` | Close combat | Any registered material / valid grade | Generated | Material band | 7 | No fixed element | 35.7 | 940 / 940 | 15 / +40 | 3 | 2 | Material × rarity | 5 | — |
| ![Cestus](../../src/assets/inventory/item-cestus.png)<br>Cestus `cestus` | Close combat | Any registered material / valid grade | Generated | Material band | 8 | No fixed element | 42 | 900 / 900 | 8 / +15 | 9 | 2 | Material × rarity | 5 | — |
| ![Dragon Greatsword](../../src/assets/inventory/item-set15_melee_2h.png)<br>Dragon Greatsword `set15_melee_2h` | Two-handed (Set) | Platinum B | Set | 16 | 22 | No fixed element | 74 | 1300 / 1300 | 3 / +30 | 18 | 7.5 | 400 | 6 / 7 / 7 combo | — |
| ![Dark steel sword](../../src/assets/inventory/item-melee_1h.png)<br>Dark steel sword `melee_1h` | One-handed | Any registered material / valid grade | Generated | Material band | 10 | No fixed element | 42 | 1100 / 1100 | 3 / +10 | 5 | 3 | Material × rarity | 10 generic; authored combo varies | Non-ammunition guards/foci |
| ![Hammer](../../src/assets/inventory/item-hammer.png)<br>Hammer `hammer` | One-handed | Any registered material / valid grade | Generated | Material band | 15 | No fixed element | 37 | 1200 / 1200 | 0 / +25 | 15 | 5 | Material × rarity | 10 | Non-ammunition guards/foci |
| ![Mace](../../src/assets/inventory/item-mace.png)<br>Mace `mace` | One-handed | Any registered material / valid grade | Generated | Material band | 13 | No fixed element | 38 | 1050 / 1050 | 2 / +15 | 11 | 4.5 | Material × rarity | 10 | Non-ammunition guards/foci |
| ![Axe](../../src/assets/inventory/item-axe.png)<br>Axe `axe` | One-handed | Any registered material / valid grade | Generated | Material band | 14 | No fixed element | 40 | 1350 / 1350 | 4 / +20 | 10 | 4 | Material × rarity | 10 | Non-ammunition guards/foci |
| ![Spear](../../src/assets/inventory/item-spear.png)<br>Spear `spear` | Pole weapons | Any registered material / valid grade | Generated | Material band | 12 | No fixed element | 72 | 1100 / 1100 | 5 / +10 | 6 | 3.5 | Material × rarity | 14 | Non-ammunition guards/foci |
| ![Polearm](../../src/assets/inventory/item-polearm.png)<br>Polearm `polearm` | Pole weapons | Any registered material / valid grade | Generated | Material band | 21 | No fixed element | 82 | 1550 / 1550 | 3 / +20 | 16 | 6.5 | Material × rarity | 14 | — |
| ![Crimson Blade](../../src/assets/inventory/item-set1_melee_1h.png)<br>Crimson Blade `set1_melee_1h` | One-handed (Set) | Orichalcum A+ | Set | 30 | 10 | No fixed element | 42 | 1100 / 1100 | 3 / +10 | 5 | 3 | 680 | 10 generic; authored combo varies | Non-ammunition guards/foci |
| ![Tempest Lance](../../src/assets/inventory/item-set13_spear.png)<br>Tempest Lance `set13_spear` | Pole weapons (Set) | Platinum B | Set | 16 | 12 | No fixed element | 72 | 1100 / 1100 | 5 / +10 | 6 | 3.5 | 400 | 14 | Non-ammunition guards/foci |
| ![Solar Maul](../../src/assets/inventory/item-set8_hammer.png)<br>Solar Maul `set8_hammer` | One-handed (Set) | Platinum B | Set | 16 | 15 | No fixed element | 37 | 1200 / 1200 | 0 / +25 | 15 | 5 | 400 | 10 | Non-ammunition guards/foci |
| ![Greatsword](../../src/assets/inventory/item-melee_2h.png)<br>Greatsword `melee_2h` | Two-handed | Any registered material / valid grade | Generated | Material band | 22 | No fixed element | 74 | 1300 / 1300 | 3 / +30 | 18 | 7.5 | Material × rarity | 6 / 7 / 7 combo | — |
| ![Great Hammer](../../src/assets/inventory/item-great_hammer.png)<br>Great Hammer `great_hammer` | Two-handed | Any registered material / valid grade | Generated | Material band | 30 | No fixed element | 60 | 1950 / 1950 | 0 / +50 | 32 | 9 | Material × rarity | 8 / 12 combo | — |
| ![Great Axe](../../src/assets/inventory/item-great_axe.png)<br>Great Axe `great_axe` | Two-handed | Any registered material / valid grade | Generated | Material band | 26 | No fixed element | 63 | 1800 / 1800 | 5 / +35 | 24 | 8 | Material × rarity | 6 / 7 / 7 combo | — |
| ![Venom Fang](../../src/assets/inventory/item-set12_dagger.png)<br>Venom Fang `set12_dagger` | Close combat (Set) | Platinum B | Set | 16 | 6 | No fixed element | 35.7 | 814.815 / 814.815 | 15 / +40 | 2 | 1 | 400 | 5 | Non-ammunition guards/foci |

## Ranged and throwing

| Image / weapon / ID | Subtype | Material / Grade | Rarity | Level | Physical base | Elemental base / default channel | Reach | Profile / default duration (ms) | Crit / crit damage (pp) | Push | Weight | Max durability | Stamina | Off-hand | Projectile speed | Reload (ms) | MP |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ![Lunar Longbow](../../src/assets/inventory/item-set9_bow.png)<br>Lunar Longbow `set9_bow` | Ranged (Set) | Platinum B | Set | 16 | 12 | No fixed element | 0 | 700 / 700 | 5 / +15 | 4 | 2 | 400 | 8 | `arrow_quiver`, `set9_arrow_quiver` | 420 | — | 0 |
| ![Bow](../../src/assets/inventory/item-bow.png)<br>Bow `bow` | Ranged | Any registered material / valid grade | Generated | Material band | 12 | No fixed element | 0 | 700 / 700 | 5 / +15 | 4 | 2 | Material × rarity | 8 | `arrow_quiver`, `set9_arrow_quiver` | 420 | — | 0 |
| ![Crossbow](../../src/assets/inventory/item-crossbow.png)<br>Crossbow `crossbow` | Ranged | Any registered material / valid grade | Generated | Material band | 20 | No fixed element | 0 | 1070 / 1070 | 8 / +25 | 10 | 4 | Material × rarity | 10 | `bolt_quiver` | 600 | 850 | 0 |
| ![Shuriken](../../src/assets/inventory/item-shuriken.png)<br>Shuriken `shuriken` | Throwing | Any registered material / valid grade | Generated | Material band | 7 | No fixed element | 0 | 350 / 350 | 10 / +15 | 2 | 0.5 | Material × rarity | 5 | Non-ammunition guards/foci | 500 | — | 0 |

## Magical

| Image / weapon / ID | Subtype | Material / Grade | Rarity | Level | Physical base | Elemental base / default channel | Reach | Profile / default duration (ms) | Crit / crit damage (pp) | Push | Weight | Max durability | Stamina | Off-hand | Projectile speed | Reload (ms) | MP |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ![Astral Scepter](../../src/assets/inventory/item-set2_staff_1h.png)<br>Astral Scepter `set2_staff_1h` | Magic (Set) | Orichalcum A+ | Set | 30 | — | 15 / ice | 0 | 650 / 650 | 3 / +15 | 6 | 2.5 | 680 | Mana cast | Non-ammunition guards/foci | 290 | — | 7 |
| ![Forbidden Rod](../../src/assets/inventory/item-set10_wand.png)<br>Forbidden Rod `set10_wand` | Magic (Set) | Platinum B | Set | 16 | — | 10 / electric | 0 | 480 / 480 | 5 / +10 | 3 | 1 | 400 | Mana cast | Non-ammunition guards/foci | 320 | — | 5 |
| ![Wand](../../src/assets/inventory/item-wand.png)<br>Wand `wand` | Magic | Any registered material / valid grade | Generated | Material band | — | 10 / electric | 0 | 480 / 480 | 5 / +10 | 3 | 1 | Material × rarity | Mana cast | Non-ammunition guards/foci | 320 | — | 5 |
| ![Staff 1H](../../src/assets/inventory/item-staff_1h.png)<br>Staff 1H `staff_1h` | Magic | Any registered material / valid grade | Generated | Material band | — | 15 / ice | 0 | 650 / 650 | 3 / +15 | 6 | 2.5 | Material × rarity | Mana cast | Non-ammunition guards/foci | 290 | — | 7 |
| ![Staff 2H](../../src/assets/inventory/item-staff.png)<br>Staff 2H `staff` | Magic | Any registered material / valid grade | Generated | Material band | — | 22 / fire | 0 | 850 / 850 | 0 / +30 | 15 | 3 | Material × rarity | Mana cast | — | 250 | — | 10 |

## Unarmed and unsupported types

| Profile | Equipment status | Base profile |
| --- | --- | --- |
| fist | Unarmed fallback, no catalog item | 3 base, 850 ms, 20 reach, 2% crit, +0 pp crit damage, 4 push |
| Additional throwing types | No other registered throwing definition | — |

## Combat timing and costs

| Profile | Base Stamina | Authored stage duration / recovery (ms) | Stage cost fractions | Attribute scaling STR / DEX / AGI / INT |
| --- | --- | --- | --- | --- |
| `melee_1h` | 10 | 380 / 0; 340 / 0; 400 / 0 | 30% / 33% / 37% | 1 / 0.5 / 0 / 0 |
| `hammer` | 10 | 430 / 0; 390 / 0; 440 / 0 | 30% / 33% / 37% | 1.5 / 0 / 0 / 0 |
| `mace` | 10 | 410 / 0; 365 / 0; 455 / 0 | 30% / 33% / 37% | 1.5 / 0 / 0 / 0 |
| `axe` | 10 | 410 / 0; 375 / 0; 460 / 0 | 30% / 33% / 37% | 1.5 / 0 / 0 / 0 |
| `melee_2h` | 20 | 710 / 240; 800 / 0; 780 / 420 | 30% / 33% / 37% | 1.5 / 0 / 0 / 0 |
| `great_hammer` | 20 | 950 / 0; 900 / 250 | 40% / 60% | 1.8 / 0 / 0 / 0 |
| `great_axe` | 20 | 650 / 200; 900 / 0; 800 / 350 | 30% / 33% / 37% | 1.6 / 0 / 0 / 0 |
| `spear` | 14 | 355 / 0; 390 / 0; 510 / 0 | 30% / 33% / 37% | 0.6 / 0.9 / 0 / 0 |
| `polearm` | 14 | 400 / 0; 420 / 0; 620 / 0 | 30% / 33% / 37% | 1 / 0.5 / 0 / 0 |
| `dagger` | 5 | 315 / 0; 290 / 0; 345 / 0 | 30% / 33% / 37% | 0 / 1.2 / 0 / 0 |
| `dual_dagger` | 5 | 320 / 0; 305 / 0; 375 / 0 | 30% / 33% / 37% | 0 / 1.2 / 0 / 0 |
| `fist` | 5 | 310 / 0; 310 / 0; 560 / 0 | 30% / 33% / 37% | 0.5 / 0 / 0.3 / 0 |
| `cestus` | 5 | 310 / 0; 310 / 0; 560 / 0 | 30% / 33% / 37% | 0.8 / 0 / 0.4 / 0 |
| `bow` | 8 | Single action/profile | — | 0 / 1.2 / 0 / 0 |
| `crossbow` | 10 | Single action/profile | — | 0 / 1.2 / 0 / 0 |
| `wand` | 0 | Single action/profile | — | 0 / 0 / 0 / 1.5 |
| `staff_1h` | 0 | Single action/profile | — | 0 / 0 / 0 / 1.5 |
| `staff` | 0 | Single action/profile | — | 0 / 0 / 0 / 1.7 |
| `shuriken` | 5 | Single action/profile | — | 0 / 0.8 / 0.2 / 0 |

## Sources

- [src/pixi/arsenal.ts](../../src/pixi/arsenal.ts)
- [src/pixi/balance.ts](../../src/pixi/balance.ts)
- [src/pixi/combat.ts](../../src/pixi/combat.ts)
- [src/pixi/inventory.ts](../../src/pixi/inventory.ts)
- [src/pixi/equipmentData.ts](../../src/pixi/equipmentData.ts)
- [src/pixi/character.ts](../../src/pixi/character.ts)
- [docs/heavy-combo-v6.md](../../docs/heavy-combo-v6.md)
- [docs/equipment-progress.md](../../docs/equipment-progress.md)
- [docs/materials/coverage.md](../../docs/materials/coverage.md)
