# Developer equipment tools

- Keep Developer Item Library reachable from Gameplay Settings in development and from /dashboard?equipment-lab#library. Preserve Item Library, Item Generator, Trait Lab, Set Library and Character Preview together, including builds, partial sets, level, durability and combat probes.
- Enumerate the runtime catalog and reuse generation, inspection, trait, set and transfer rules. Check new categories, Legendary rolls and Set pieces. Adding or equipping must use the inspected roll and leave inventory unchanged on failure.
- Keep all lab writes under pixi.lab.* and never import, migrate or overwrite player saves in the lab. Guard UI, lazy imports and diagnostic listeners with import.meta.env.DEV.
- When changing equipment or developer tooling, run inventory and lab tests, exercise all tabs in a browser with a seeded player save, verify the save stays unchanged and check production output and the lab URL for exposed tools.
