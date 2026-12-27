# Approved Arena and progression update

## Runtime

| Area | Files |
| --- | --- |
| Level and resource derivation | `src/pixi/progression.ts`, `playerResources.ts`, `stamina.ts`, `encounter.ts` |
| Defeat attribution and rewards | `src/pixi/enemies.ts`, `character.ts`, `rewards.ts` |
| Ground loot, currency and stash | `src/pixi/ground.ts`, `treasure.ts`, `inventory.ts`, `src/components/Inventory.tsx` and `Inventory.css` |
| Seal and starter | `src/pixi/seals.ts`, `legend.ts`, `equipmentData.ts`, `inventory.ts` |
| Arena and deployment | `src/pixi/arenaMode.ts`, `src/stores/storeData.ts`, `src/components/MainScene.tsx`, `ArenaSetup.tsx`, `EquipmentLab.tsx`, `EnemyLibrary.tsx`, `Settings/GameplaySettings.tsx`, `src/pixi/enemyView.ts`, `.env.arena`, `package.json`, `.gitignore` |
| HUD and status | `src/components/PlayerHUD.tsx`, `CharacterStatus.tsx`, `MainScene.css` |
| Regression | `tests/arenaRewards.test.mjs`; existing generation/trait tests separate fixed-rarity starter definitions from random templates |

The level curve matches all nine reference points and totals 420,685 EXP. A level 40 Player gets +78 maximum Mana and Stamina and natural regeneration multipliers ×1.78 Mana and ×1.585 Stamina before separate gear modifiers. Recalculation preserves current resources below the new maximum. New characters receive Wooden Seal. Valid older saved inventories retain their equipped items and level. Wallet and material state is carried in the same atomic saved inventory record. The deployed Arena mode uses dedicated `pixi.lab.arena.*` keys.

Base rarity is conditional on the approved independent drop chance. An unavailable chosen pool results in no equipment from that roll without rerolling rarity. For inactive reserve hands use the older approved Base-per-candidate odds; active and reserve identity are deduplicated. On confirmed transfer the actor's inventories release the dropped IDs. The reward uses Player attribution and runs at the final defeat transition, after death prevention. Ground loot stores item data without a reference to the actor.

## Artwork

- Pixel_art_agent compilers `scripts/off-hand-redesign.cjs` and `scripts/reward-icons.cjs`.
- Off-hand editable sources and comparison in `assets/equipment/off-hand/`. Six ordinary types by six materials and all six Set definitions. Orb cores, rims, book forms and container accents are static pixels on the runtime sprite; existing held and floating transforms still determine motion.
- Wooden Seal, ten Slime cores, Goblin Ear, Orc Ear and three denominations have editable files in `assets/equipment/rewards/`.
- Runtime PNGs in `src/assets/inventory/`, `src/assets/standard/`, and the two existing royal cells in `src/assets/sets/royal.png`.

## Remaining configuration

| Topic | Current treatment |
| --- | --- |
| Guardian Seal strength, duration and cooldown | Shared absorption hook supports these values. No permanent item activates it without approved numbers. |
| Seal Skill Resonance | Locked pending Player Skill design. Existing Set Hidden Resonance remains separate. |
| Dragon | EXP and Dragon-specific materials deferred. |
| Naturally swallowed Copper | Arena fixture available. No natural ownership and quantity table supplied. |
| World Map | Ground expiry and explicit Arena boundary cleanup available. No travel gameplay. |

See [Arena deployment](wiki/arena-testing.md), [progression table](wiki/progression.md), [loot tables](wiki/loot.md), and [Wiki index](wiki/README.md).

## Verification

- 362 regression tests passed. Both the normal production build and the explicit Arena production build passed TypeScript and Vite.
- Browser preview of the Arena production artifact verified the five equipment tabs, direct Wooden Seal equip, Level 39 → 40, Stored Slime loot fixture and an unchanged normal-save sentinel. The ordinary production artifact excluded the Arena panels even with legacy flags.
- In the live PixiJS scene, mouse combat defeated a level 1 Slime and awarded 8 EXP once. E picked up the equipment. This pickup case forced a base drop in the browser fixture only. A separate controlled lethal-hit scenario exercised Second Life, final defeat and exclusion of destroyed equipment.
- Inspected the Off-hand comparison and representative Goblin/Orc poses in PixiJS. Off-hand comparison and Wooden Seal were opened in Aseprite. Artwork review did not exhaust every material, action and facing on all three rigs.
- Checked 633 local Wiki and report links. No build was deployed.
