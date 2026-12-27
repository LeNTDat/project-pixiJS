# Inventory, equipment artwork and Player requirements revision

## Implementation

| Area | Changed paths |
| --- | --- |
| Inventory | `src/components/Inventory.tsx`, `Inventory.css` and `ItemStats.tsx`. Backpack and Materials share the existing item-cell artwork and a single 4×4 grid. Currency is in the footer. |
| Player equipment qualification | `src/pixi/itemRequirements.ts`, `inventory.ts`, `lab.ts`, `src/stores/storeData.ts`, and `src/components/EquipmentLab.tsx`. Natural Character Setup attributes are the qualification baseline. |
| Player HP | `src/pixi/playerResources.ts`. The existing HUD, Status and Encounter derive Player stats through this shared path. |
| Artwork | `src/pixi/armor.ts`, inventory PNGs, three standard worn strips, two Set worn sprites and the Crimson Aegis cell in the royal atlas. Existing sprite sizes and grip coordinates are retained. |
| Regression | `tests/playerRequirements.test.mjs` adds Player HP, qualification and full-backpack save migration tests. |

Existing invalid equipment is moved into available backpack slots with its instance intact. If the backpack is full, it remains parked in its slot without usage, armor, guard or Set contributions. Changing level or permanent attributes re-evaluates the saved loadout. New invalid equip and swap attempts return feedback before changing ownership. Arena previews can inspect items that the active Player cannot equip.

The [Wiki requirement matrix](wiki/equipment-requirements.md) lists all registered types and primary material increments. Seals, ordinary accessories and ammo have no new attribute thresholds. The [HP reference table](wiki/progression.md) lists 100, 145, 195, 245 and 295 HP at the five reference levels. Enemy scaling is shared with neither the new HP increment nor Player qualification.

## Editable artwork

The main Desktop Pixel_art_agent contains `scripts/refine-equipment.cjs` and the targeted exports in `scripts/off-hand-redesign.cjs`. Source files use editable layers. Open `assets/equipment/refined/representative-samples.aseprite`, `seal-comparison.aseprite`, and `assets/equipment/off-hand/comparison.aseprite`. The standard Shield, Big Shield, and Spellbook files sit beside the Off-hand comparison. Other revised sources there are Crimson Aegis, Solar Bulwark, and Forbidden Codex.

Iron Seal retains the approved original PNG. The Seal tier icons use the existing item definitions. Open and closed Spellbooks use static pixel variants on the existing animation anchors. Orb and ammunition exports were skipped for this revision.

## Enemy audit

A seeded pass checked 5,760 primary and 5,760 forced-reserve configurations covering both humanoid species, all 12 classes, six ranks and levels 1–40. 1,396 primary configurations and 627 reserve configurations fail at least one Player requirement. The [audit](enemies/player-attribute-requirements-audit.md) lists the affected classes, weapons, material breakdown and conditional legal alternatives. Enemy generation and combat continue under the pre-existing policy.

## Validation

- 365 regression tests passed.
- Browser checks cover tab replacement, common slot sizes, material tooltips and counts, wallet placement, 24 resolution and scale settings, Great Sword rejection and successful qualification, and HP 295 without healing on recalculation.
- The Goblin and Orc modular runtime was inspected on representative poses. Full manual animation coverage for all 18 ordinary revised Off-hand combinations remains a visual approval step.
- EXP, loot balancing, currency balancing, character progression scope, and combat timing remain outside this revision.
