# Equipment checkpoint

## Delivered
- [79 traits](traits.md), [15 sets](sets.md), [five powers](resonance.md). Definitions in src/pixi/content.ts, instance data in equipmentData.ts, registration and eligibility in legend.ts, persistence and derived modifiers in inventory.ts. Fixed pieces have IDs setN_slot. Duplicate definitions contribute once per threshold. Repair accrues in equipped seconds.
- Sets 1–2 use Orichalcum A+ at 30, 3–5 Mithril A at 24 and 6–15 Platinum B at 16. These are initial tuning choices. Fixed stats are inherited from the matching weapon or guard and shared armor templates. Fixed bonuses come from register(). Normal legendary generation uses 30% trait chance with 65/30/5 weights and a 30% seal roll only for exclusives. A slot with no exclusive pool cannot roll an exclusive.
- Shared effects in powers.ts and the inventory, stamina and status hooks. Explicit normal and upgraded magnitudes are selected by val(). Current play supports 60 exclusive IDs from 30 equipped families. Bare fists have no item and dual daggers have no current combat profile. LT11–12 and LT15–16 remain inaccessible. No exclusive trait was assigned to the Seal.
- Runtime dispatch is in encounter.ts and character.ts. Secondary hits have explicit sources and do not trigger another hit chain, lifesteal or duplicate kill payouts. Cooldowns stay on the character through equipment changes, in memory for the current session. Discovery and awakening persist in inventory saves.
- Visuals use 32 px icons, the worn atlas, native rig alpha and attachment transforms. EquipmentView and wearables.ts combine visible components per pose. Implied body parts in flattened attacks and tucked rolls use region masks. Character source pixels are unchanged. Rings, seals and necklaces have no body artwork.
- Development only at /dashboard?equipment-lab using pixi.lab.inventory.v1. Open Equipment Lab, select a set and count, or use Archer, Tank or Poison. Loading a preset replaces only the lab inventory. For a mixed loadout add individual items, then equip with I. Slots 0–15 are the bag and 16–26 are equipped. Use restore before checking mana cost. V triggers active powers. Low and lethal simulate health thresholds. The production bundle was checked for the absence of the lab and probe controls.

## Validation
- 134 Node tests passed, including 29+1 new tests in tests/legend.test.mjs. All 15 complete sets, three mixed builds, duplicate pieces, fractional wear, capacity, migration, sealed progress and all 60 obtainable exclusive state transitions checked. The latter use injected qualifying events, not a live monster campaign.
- TypeScript and production build passed. Vite warned about the main chunk above 500 kB.
- Chrome at 1280×720 in isolated storage. Captured every full set, mixed gear, detail, status, sealed progress and all five powers. Captured movement, jumps, rolls and attacks in both directions, aim and shield guard. See [equipped contact sheet](screenshots/sets-equipped.png). Asset sources live in the independent artwork repository.

## Pending and constrained
- The live scene has one training target. groupHits.ts exercises aligned pierce, reverse sweep, ricochet, chain, splash and poison propagation using simulated additional targets. No unrelated AI, monster spawns, currency or encounter tracking added. Slime and Orc objectives require species events. Boss limits, terrain collision and gold rewards await those systems.
- Several visual attacks use short-range or delayed damage events and shared pixel bursts instead of individually animated traveling objects. Mirror Guard returns projectile damage through the secondary event route. Shadows replay recent sprites and damage on confirmed hits instead of running independent physics. Projectile homing, ground effects and proximity checks are simplified for the training lane. The resurrection pose uses a brief rig compression. A full animation-by-animation art pass and balance testing remain.
- No production acquisition or level progression added. No commits, push or deployment.

## Enemy drops V1 — design only

[Reward pipeline and offline estimates](enemies/enemy-loot.md) cover reserves, surviving instances and ground pickup. Alternative Set weights await approval. No runtime, save migration or UI delivered.
