# Enemy equipment compatibility audit

The Player policy was evaluated against natural Enemy attributes without enabling it on Enemy actors. The audit sampled one seeded generated primary per combination of two species, 12 classes, six ranks and levels 1–40 at Tier 5. It requested the existing forced reserve fixture when available. Primary counts include armor and accessories; reserve counts inspect the alternative hands only. This measures seeded outcomes, not all equipment permutations or natural reserve spawn probability.

| Scope | Generated | Fails at least one Player requirement |
| --- | ---: | ---: |
| Primary | 5760 | 1396 |
| Reserve hands | 5760 | 627 |

The failing loadouts contain 3764 individually ineligible equipped items. No Enemy attributes or generation weights were changed.

| Species and class | Primary failures | Reserve failures |
| --- | ---: | ---: |
| Goblin Warrior | 29 | 18 |
| Goblin Defender | 36 | 40 |
| Goblin Archer | 60 | 0 |
| Goblin Berserker | 40 | 38 |
| Goblin Knight | 45 | 36 |
| Goblin Spearman | 80 | 18 |
| Goblin Rogue | 127 | 0 |
| Goblin Assassin | 145 | 0 |
| Goblin Brawler | 29 | 0 |
| Goblin Marksman | 62 | 46 |
| Goblin Mage | 128 | 28 |
| Goblin Shaman | 101 | 83 |
| Orc Warrior | 11 | 27 |
| Orc Defender | 21 | 9 |
| Orc Archer | 24 | 24 |
| Orc Berserker | 74 | 75 |
| Orc Knight | 27 | 27 |
| Orc Spearman | 80 | 23 |
| Orc Rogue | 97 | 24 |
| Orc Assassin | 72 | 38 |
| Orc Brawler | 24 | 0 |
| Orc Marksman | 18 | 6 |
| Orc Mage | 29 | 34 |
| Orc Shaman | 37 | 33 |

| Base item | Failing copies by material |
| --- | --- |
| axe | Iron: 12 |
| big_shield | Iron: 63 · Steel: 15 · Platinum: 1 |
| bow | Iron: 24 |
| cestus | Iron: 42 |
| Chest | Iron: 455 · Steel: 109 · Platinum: 44 · Mithril: 12 · Orichalcum: 6 |
| crossbow | Iron: 54 |
| dagger | Iron: 63 |
| dual_dagger | Iron: 36 · Steel: 3 |
| Feet | Iron: 254 · Steel: 29 · Platinum: 11 · Mithril: 4 |
| great_axe | Iron: 127 · Steel: 15 · Platinum: 2 |
| great_hammer | Iron: 33 · Steel: 1 |
| hammer | Iron: 36 |
| Hands | Iron: 224 · Steel: 32 · Platinum: 8 · Mithril: 2 |
| Head | Iron: 234 · Steel: 29 · Platinum: 11 · Mithril: 1 |
| Legs | Iron: 342 · Steel: 67 · Platinum: 14 · Mithril: 2 |
| mace | Iron: 32 |
| melee_1h | Iron: 170 · Steel: 5 |
| melee_2h | Iron: 121 · Steel: 18 · Platinum: 2 |
| orb | Iron: 99 · Platinum: 39 · Orichalcum: 14 · Steel: 46 · Mithril: 19 |
| polearm | Iron: 31 |
| shield | Iron: 150 · Steel: 20 · Platinum: 13 · Mithril: 10 · Orichalcum: 8 |
| shuriken | Iron: 37 |
| spear | Iron: 73 · Steel: 1 |
| spellbook | Iron: 133 · Orichalcum: 23 · Steel: 35 · Mithril: 26 · Platinum: 25 |
| staff | Iron: 88 · Steel: 1 |
| staff_1h | Iron: 53 |
| wand | Iron: 55 |

## Candidate alternatives for future policy

Test alternatives against the actual class and natural stats before enabling an Enemy requirement policy. Iron removes only the material increment. For low STR, prefer an already compatible Dagger/Shuriken for DEX/AGI classes. For high STR and low DEX, try a compatible Iron Hammer for Warrior or Defender. Consider Iron Wand for Mana casters when natural INT reaches 10, with no focus until their INT reaches its threshold. For mismatched off-hand, keep the main weapon and leave the off-hand empty where the class allows it. A Defender with no legal shield or a class with no legal primary needs a design decision. Preserve the authored Enemy behavior pending review.

Sources: [requirements](../../src/pixi/itemRequirements.ts), [Enemy generation](../../src/pixi/enemyEquipment.ts), and [natural Enemy attributes](../../src/pixi/enemyStats.ts).
