# Arena Testing Tools

[Wiki index](README.md)

| Area | Controls |
| --- | --- |
| Item Library | Browse runtime catalog, inspect and equip in the Arena |
| Item Generator | Material, Grade, Rarity and compatible affix selections |
| Trait Lab | Compatible Trait and state |
| Set Library | Complete or partial sets and compatible enchants |
| Character Preview | Current equipped artwork |
| Enemy Library | Spawn individuals/groups with species, class, level, rank and Tier; inspect gear and durability |
| Character Setup | Set Level, EXP, attributes and current resources |
| Arena Controls | Restore resources, reset arena, remove enemies, clear ground, run seeded fixture |

Open Dashboard for Character Setup, Equipment Lab, Enemy Library and the Arena controls. Arena fixtures write to the existing isolated testing namespace, separate from regular player progress. Legacy query links continue to open the same Dashboard.

## Deployment configuration

The normal Vercel configuration builds with **npm run build** and serves **dist**. Arena Testing is enabled by default during the current development phase. To disable it for release, set the build environment variable **VITE_ARENA_TESTING=false** and rebuild. The existing `build:arena` command remains available for prior workflows. Use `npm run preview` to test the normal production output locally.


## Sources

- [package.json](../../package.json)
- [.env.arena](../../.env.arena)
- [vercel.json](../../vercel.json)
- [src/components/ArenaSetup.tsx](../../src/components/ArenaSetup.tsx)
- [src/components/EquipmentLab.tsx](../../src/components/EquipmentLab.tsx)
- [src/stores/storeData.ts](../../src/stores/storeData.ts)

