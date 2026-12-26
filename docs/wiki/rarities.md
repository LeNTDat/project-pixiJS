# Rarities

[Wiki index](README.md)

| Rarity | UI color / tint | Ordinary affixes | Trait roll | Durability × | Wear × | Repair | Status / purpose |
| --- | --- | --- | --- | --- | --- | --- | --- |
| COMMON | Default UI / — | 0–0 | — | 1 | 1 | — | Starter and ordinary generation |
| UNCOMMON | #56D88A / #56D88A26 | 1–2 | — | 1 | 1 | — | Green quality; 1–2 distinct draws |
| RARE | #569DFF / #569DFF26 | 3–4 | — | 1 | 1 | — | Blue quality; 3–4 distinct draws |
| LEGENDARY | #FF545D / #FF545D30 | 5–5 | Eligible | 5 | 0.5 | — | Five distinct draws, exactly one standout; runtime does not roll the optional sixth |
| RUNES | #98765B / #503B302E | 0–0 | — | 0 | 0 | — | Reserved; ordinary creation rejects it. Dwarven craftsmanship and existing owners are design sources |
| SET | #BD78FF / #BD78FF26 | 0–0 | — | 2 | 1 | +1 per 30 s while equipped | Registered Set definition only; two fixed and two random engravings via separate pools |

Legendary items roll Trait eligibility separately. CT, UT and LT are **Trait ranks**, not item rarities. Uncommon and Rare carry dismantle metadata; that alone does not establish a crafting or dismantle workflow. Runes life and wear values are reserved placeholders. Player gear at zero durability is unusable; Enemy equipment destruction is documented in [Enemy ranks](enemy-ranks.md).

## Sources

- [src/pixi/equipmentData.ts](../../src/pixi/equipmentData.ts)
- [src/pixi/legend.ts](../../src/pixi/legend.ts)
- [src/pixi/inventory.ts](../../src/pixi/inventory.ts)
- [src/pixi/enemies.ts](../../src/pixi/enemies.ts)
- [docs/equipment-progress.md](../../docs/equipment-progress.md)
- [docs/enemies/phase-3.4-durability-weight.md](../../docs/enemies/phase-3.4-durability-weight.md)
