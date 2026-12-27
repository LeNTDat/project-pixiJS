# Enemy Loot V1

[Wiki index](README.md)

EXP and loot run at final Player-attributed defeat. The equipment, material, currency and stored Slime sources are independently resolved. Loot uses the actor position at final defeat and remains after its death clip completes.

## Base equipment

Roll the rank's Base chance first. On success roll one conditional rarity, then choose a level-eligible template and a valid material and grade. Runes are excluded. An empty selected pool grants no base item for that roll. In particular, a Set roll below level 16 has no candidates. The rarity is not rerolled or redistributed. Enemy equipped-item generation weights are separate.

| Rank | Base % | Common % | Uncommon % | Rare % | Legendary % | Set % | Effective Legendary % | Effective Set % |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Normal | 10 | 85 | 14 | 1 | 0 | 0 | 0 | 0 |
| Veteran | 15 | 60 | 32 | 7.99 | 0.01 | 0 | 0.0015 | 0 |
| Elite | 25 | 30 | 47 | 22 | 1 | 0 | 0.25 | 0 |
| Champion | 40 | 0 | 40 | 56 | 3.5 | 0.5 | 1.4 | 0.2 |
| Mini Boss | 65 | 0 | 20 | 72 | 6 | 2 | 3.9 | 1.3 |
| Boss | 100 | 0 | 0 | 85 | 12 | 3 | 12 | 3 |

## Equipped equipment

Each surviving active item is rolled once. The approved older reserve-only rates apply only to inactive hand items; if that exact instance is active when its owner dies, only the active rate applies. Destroyed gear is excluded. Transfer retains the ItemInstance ID, affixes, Trait and its state/progress, Set metadata, and both durability values.

| Rarity | Equipped % | Inactive reserve % |
| --- | --- | --- |
| COMMON | 20 | 20 |
| UNCOMMON | 15 | 12 |
| RARE | 10 | 6 |
| LEGENDARY | 4 | 1 |
| SET | 2 | 0.5 |
| RUNES | 0 | 0 |

## Materials and stored Slime loot

One material per successful roll. Slime produces its own core at base 35%, Goblin and Orc produce their respective ear at 30%. The rank multipliers in order are 1, 1.2, 1.5, 1.8, 2 and 2.5. The final probability caps at 90%. Dragon materials are deferred.

| Material | Icon |
| --- | --- |
| Green Slime Core | ![Green Slime Core](../../src/assets/inventory/item-green_core.png) |
| Blue Slime Core | ![Blue Slime Core](../../src/assets/inventory/item-blue_core.png) |
| Red Slime Core | ![Red Slime Core](../../src/assets/inventory/item-red_core.png) |
| Yellow Slime Core | ![Yellow Slime Core](../../src/assets/inventory/item-yellow_core.png) |
| Purple Slime Core | ![Purple Slime Core](../../src/assets/inventory/item-purple_core.png) |
| Orange Slime Core | ![Orange Slime Core](../../src/assets/inventory/item-orange_core.png) |
| Cyan Slime Core | ![Cyan Slime Core](../../src/assets/inventory/item-cyan_core.png) |
| White Slime Core | ![White Slime Core](../../src/assets/inventory/item-white_core.png) |
| Pink Slime Core | ![Pink Slime Core](../../src/assets/inventory/item-pink_core.png) |
| Black Slime Core | ![Black Slime Core](../../src/assets/inventory/item-black_core.png) |
| Goblin Ear | ![Goblin Ear](../../src/assets/inventory/item-goblin_ear.png) |
| Orc Ear | ![Orc Ear](../../src/assets/inventory/item-orc_ear.png) |

Slimes do not equip the stored items. Approved ownership chances by rank are 10%, 20%, 35%, 50%, 75%, 100%; owned item counts are 1, 1, 1–2, 1–3, 2–4, 3–5. Generated owned gear starts at 10–60% durability. Naturally generated stored gear receives the existing per-rarity base candidate roll from the previous approved equipment loot table. Explicit stored-item fixtures and stored Copper transfer once. Natural swallowed-Copper quantities and chances are not specified, so a deterministic Arena fixture exercises that path. The latest independent Base Equipment requirement supersedes the older proposal that Slime storage replaces a base roll.

## Currency and stash

The wallet stores integer Copper. 100 Copper = 1 Silver and 100 Silver = 1 Gold. Currency pickups are automatic in the existing pickup radius and do not consume a normal slot. Enemy Copper rolls uniformly from the closed interval for its rank times its level.

| Rank | Minimum Copper × Level | Maximum Copper × Level |
| --- | --- | --- |
| Normal | 1 | 3 |
| Veteran | 2 | 5 |
| Elite | 4 | 8 |
| Champion | 8 | 15 |
| Mini Boss | 20 | 40 |
| Boss | 50 | 100 |

Materials use 16 slots with 99 per stack. Press E to pick up within range. Matching stacks are filled first and empty slots are used next. A partial pickup leaves the remainder on the ground. Inventory saves store the wallet and materials separately from equipment slots.

## Ground lifetime

| Source | Lifetime |
| --- | --- |
| Enemy ordinary equipment, materials and currency | 5 minutes or map exit |
| Enemy Legendary and Set equipment | Until map exit |
| Player manual drop, including Legendary and Set | 10 seconds |

The Arena reset and explicit clear remove ground loot. Spawning an Enemy group or clearing only Enemy actors leaves the ground unchanged. World Map travel remains outside this update.


## Sources

- [src/pixi/rewards.ts](../../src/pixi/rewards.ts)
- [src/pixi/ground.ts](../../src/pixi/ground.ts)
- [src/pixi/treasure.ts](../../src/pixi/treasure.ts)
- [src/pixi/enemies.ts](../../src/pixi/enemies.ts)
- [src/pixi/character.ts](../../src/pixi/character.ts)
- [docs/enemies/enemy-equipment-loot.md](../../docs/enemies/enemy-equipment-loot.md)
- [docs/economy/currency.md](../../docs/economy/currency.md)
