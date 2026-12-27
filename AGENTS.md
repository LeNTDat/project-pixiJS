# Developer equipment tools

- Keep Developer Item Library and Developer Enemy Library reachable in Dashboard while Arena Testing is enabled. Preserve legacy Dashboard lab links. Preserve Item Library, Item Generator, Trait Lab, Set Library and Character Preview together, including builds, partial sets, level, durability and combat probes.
- Enumerate the runtime catalog and reuse generation, inspection, trait, set and transfer rules. Check new categories, Legendary rolls and Set pieces. Adding or equipping must use the inspected roll and leave inventory unchanged on failure.
- Keep all lab writes under pixi.lab.* and never import, migrate or overwrite player saves in the lab. Use the centralized VITE_ARENA_TESTING flag for testing UI, lazy imports and diagnostic listeners. The flag defaults to enabled, including in the normal production build.
- When changing equipment or developer tooling, run inventory and lab tests, exercise all tabs in a production preview with a seeded player save, and verify the save stays unchanged. Verify that VITE_ARENA_TESTING=false disables the tools even when opening old lab links.

Use the Wiki guides for [Arena build configuration](docs/wiki/arena-testing.md), [Player progression](docs/wiki/progression.md), and [approved reward rules](docs/wiki/loot.md). Preserve final-defeat attribution, item identity, ground lifetime and Arena save isolation.

## Enemy AI

Load [Enemy Behavior AI](docs/enemies/enemy-ai.md) only for enemy behavior, combat decisions or AI systems.

Load [Enemy Rank and Modifiers](docs/enemies/enemy-rank.md) only for enemy ranks, modifiers, enemy generation, scaling, combat balance or rewards.

Load [Enemy Classes](docs/enemies/enemy-class.md) only for enemy classes, class distribution, innate abilities, class skills or enemy weapon switching.

Load [enemy attributes](docs/enemies/enemy-attributes.md) for species bases or class growth and [enemy scaling](docs/enemies/enemy-scaling.md) for derived stats, rank order or equipment contributions.

Load [enemy resistance](docs/enemies/enemy-resistance.md) for elemental mitigation or mixed damage and [enemy stamina](docs/enemies/enemy-stamina.md) for action costs, exhaustion, stagger or guard breaks.

Load [enemy equipment](docs/enemies/enemy-equipment.md) for slots and compatibility, [generation](docs/enemies/enemy-equipment-generation.md) for rolls or weight, [durability](docs/enemies/enemy-equipment-durability.md) for wear and destruction, and [equipped loot](docs/enemies/enemy-equipment-loot.md) for item transfer and drop eligibility.

Load [death rewards](docs/enemies/enemy-loot.md) for the reward pipeline or simulations, [loot tables](docs/enemies/enemy-loot-tables.md) for candidate rolls, and [swallowed equipment](docs/enemies/slime-swallowed-equipment.md) for Slime loot.

Load [currency](docs/economy/currency.md) for wallet rewards, [materials](docs/economy/monster-materials.md) for monster drops, [material stash](docs/inventory/material-stash.md) for stacking and migration, and [ground loot](docs/inventory/ground-loot.md) for pickup, lifetime or departure warnings.

For Enemy System integration and acceptance coverage, use the [Phase 3.5 report](docs/enemies/phase-3.5-final-integration.md). Preserve animation safety when switching clips or destroying gear, and verify that removing one Enemy clears its own casts, projectiles, temporary effects and ally references while the rest of the encounter continues.

## World Map

Load [regions](docs/world/world-region.md) for geography or progression and [points](docs/world/world-point.md) for navigation, artwork coordinates or hover metadata.

Load [spawns](docs/enemies/enemy-spawn.md) only for populations and encounter distribution, [settlements](docs/enemies/enemy-settlement.md) for guards, alerts or reinforcements, and [factions](docs/enemies/enemy-faction.md) for territorial relations or targeting between factions.
