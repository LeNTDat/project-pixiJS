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

Open the Dashboard in the explicit Arena build. Legacy query links point at the same integrated tools. Arena fixtures write to the isolated testing namespace and do not alter natural probabilities. The ordinary production build excludes the testing panels.

## Deployment configuration

Set the Arena deployment build command to **npm run build:arena** and set the output directory to **dist-arena**. The dedicated [Arena deployment configuration](../../vercel.arena.json) includes the existing SPA rewrite. Configure a distinct deployment project or target for Arena testing; the normal build uses **npm run build** and **dist**. Both can be previewed locally through Vite on suitable free ports. This update does not deploy either build.


## Sources

- [package.json](../../package.json)
- [.env.arena](../../.env.arena)
- [vercel.json](../../vercel.json)
- [src/components/ArenaSetup.tsx](../../src/components/ArenaSetup.tsx)
- [src/components/EquipmentLab.tsx](../../src/components/EquipmentLab.tsx)
- [src/stores/storeData.ts](../../src/stores/storeData.ts)

