# Enemy Species

[Wiki index](README.md)

Baseline is Level 1, Normal, no generated gear, Modifiers or temporary buffs. The humanoid raw-damage column uses its fixed base animation kit, without an ItemInstance. Walk and run are nominal speeds before statuses and AI choices. Resistance values of zero are omitted. Growth lists allocation weights in CON / STR / AGI / DEX / INT order, applied to the species point budget each level. Existing images are complete idle strips; standalone frame artwork is unavailable without extraction.

| Species ID | Reference / role | Equipment | Innate action family | AI availability | Growth each level |
| --- | --- | --- | --- | --- | --- |
| Slime | Ten natural variants below | None | Slam, jump, spit, elastic | 1–5 config; default 2 | 2 points |
| Goblin | Small, agile humanoid; see class stats | Generated class loadouts | Class weapon / unarmed | 1–5 config; default 2 | 4 points |
| Orc | Heavy humanoid; see class stats | Generated class loadouts | Class weapon / unarmed | 1–5 config; default 2 | 4 points |
| Dragon | Fire Dragon below; development encounter | None | Bite, Claw, Tail, Stomp and fire attacks | 1–5 config; default 2 | 6 points |

## Slime variants

| Existing strip / runtime profile | Design label / role | Damage | Growth weights | CON / STR / AGI / DEX / INT | HP / MP / Stamina | Basic raw | Armor | Walk / run (px/s) | Resistance | Weakness | Natural basic repertoire | Species skill / behavior |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ![Green idle strip](../../src/assets/enemies/green-idle.png)<br>Green Slime | SL01 · Common Slime · Balanced | physical | 35 / 35 / 15 / 10 / 5 | 4 / 3 / 3 / 3 / 3 | 70 / 29 / 50 | 8.5 | 8 | 43.86 / 109.65 | — | — | Slam / Elastic at close range; Jump approach; Spit for Blue and White | Elastic Strike · Physical strike; 7 stamina pressure |
| ![Blue idle strip](../../src/assets/enemies/blue-idle.png)<br>Blue Slime | SL02 · Aqua Slime · Elemental control | water | 25 / 5 / 15 / 15 / 40 | 4 / 3 / 3 / 3 / 3 | 70 / 29 / 50 | 8.5 | 8 | 43.86 / 109.65 | water 50% | ice -30% | Slam / Elastic at close range; Jump approach; Spit for Blue and White | Water Splash · Wet |
| ![Red idle strip](../../src/assets/enemies/red-idle.png)<br>Red Slime | SL03 · Flame Slime · Damage over time | fire | 15 / 5 / 15 / 15 / 50 | 4 / 3 / 3 / 3 / 3 | 70 / 29 / 50 | 8.5 | 8 | 43.86 / 109.65 | fire 50% | water -30% | Slam / Elastic at close range; Jump approach; Spit for Blue and White | Flame Burst · Burn / Ignite |
| ![Yellow idle strip](../../src/assets/enemies/yellow-idle.png)<br>Yellow Slime | SL04 · Thunder Slime · Disruption | electric | 10 / 5 / 35 / 20 / 30 | 4 / 3 / 3 / 3 / 3 | 70 / 29 / 50 | 8.5 | 8 | 43.86 / 109.65 | electric 50% | earth -30% | Slam / Elastic at close range; Jump approach; Spit for Blue and White | Electric Pulse · Paralyze |
| ![Purple idle strip](../../src/assets/enemies/purple-idle.png)<br>Purple Slime | SL05 · Venom Slime · Damage over time | earth | 25 / 5 / 10 / 15 / 45 | 4 / 3 / 3 / 3 / 3 | 70 / 29 / 50 | 8.5 | 8 | 43.86 / 109.65 | earth 50% | fire -30% | Slam / Elastic at close range; Jump approach; Spit for Blue and White | Poison Pool · 2 s ground pool; up to 4 ticks every 500 ms; Earth / Poison |
| ![Orange idle strip](../../src/assets/enemies/orange-idle.png)<br>Orange Slime | SL10 · Boulder Slime · Defensive control | earth | 50 / 10 / 5 / 5 / 30 | 4 / 3 / 3 / 3 / 3 | 70 / 29 / 50 | 8.5 | 8 | 43.86 / 109.65 | earth 50% | fire -30% | Slam / Elastic at close range; Jump approach; Spit for Blue and White | Earth Prison · Earth / Bind |
| ![Cyan idle strip](../../src/assets/enemies/cyan-idle.png)<br>Cyan Slime | SL06 · Frost Slime · Crowd control | ice | 25 / 5 / 10 / 20 / 40 | 4 / 3 / 3 / 3 / 3 | 70 / 29 / 50 | 8.5 | 8 | 43.86 / 109.65 | ice 50% | wind -30% | Slam / Elastic at close range; Jump approach; Spit for Blue and White | Frost Nova · Slow / Frozen |
| ![White idle strip](../../src/assets/enemies/white-idle.png)<br>White Slime | SL09 · Wind Slime · Disruption | wind | 10 / 5 / 40 / 20 / 25 | 4 / 3 / 3 / 3 / 3 | 70 / 29 / 50 | 8.5 | 8 | 43.86 / 109.65 | wind 50% | electric -30% | Slam / Elastic at close range; Jump approach; Spit for Blue and White | Wind Blast · Blind and extra raw push +5 |
| ![Pink idle strip](../../src/assets/enemies/pink-idle.png)<br>Pink Slime | SL07 · Healing Slime · Support | physical | 45 / 15 / 10 / 5 / 25 | 4 / 3 / 3 / 3 / 3 | 70 / 29 / 50 | 8.5 | 8 | 43.86 / 109.65 | — | — | Slam / Elastic at close range; Jump approach; Spit for Blue and White | Healing Pulse · Heal 10% to self or allied Slime; living ally below 70% on resolution |
| ![Black idle strip](../../src/assets/enemies/black-idle.png)<br>Black Slime | SL08 · Vampire Slime · Offensive sustain | physical | 30 / 45 / 15 / 5 / 5 | 4 / 3 / 3 / 3 / 3 | 70 / 29 / 50 | 8.5 | 8 | 43.86 / 109.65 | — | — | Slam / Elastic at close range; Jump approach; Spit for Blue and White | Life Absorption · Heals 10% of actual HP damage (15% with EM04); physical |

## Goblin

| Existing species reference | Profile | Growth weights | CON / STR / AGI / DEX / INT | HP / MP / Stamina | Basic raw | Armor | Walk / run (px/s) | Resistance | Weakness |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ![Warrior idle strip](../../src/assets/enemies/goblin-sword-idle.png) | Warrior | 30 / 35 / 15 / 15 / 5 | 6 / 6 / 13 / 12 / 7 | 80 / 41 / 100 | 22 | 12 | 63.6 / 159 | earth 10%, wind 10% | fire -10% |

See [humanoid classes](enemy-classes.md) for every class pairing and kit.

## Orc

| Existing species reference | Profile | Growth weights | CON / STR / AGI / DEX / INT | HP / MP / Stamina | Basic raw | Armor | Walk / run (px/s) | Resistance | Weakness |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ![Warrior idle strip](../../src/assets/enemies/orc-sword-idle.png) | Warrior | 30 / 35 / 15 / 15 / 5 | 15 / 16 / 6 / 6 / 4 | 125 / 32 / 150 | 29 | 30 | 43.056 / 107.64 | fire 10%, earth 15% | electric -10%, ice -10% |

See [humanoid classes](enemy-classes.md) for every class pairing and kit.

## Fire Dragon

| Existing species reference | Profile | Growth weights | CON / STR / AGI / DEX / INT | HP / MP / Stamina | Basic raw | Armor | Walk / run (px/s) | Resistance | Weakness |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ![Fire Dragon idle strip](../../src/assets/enemies/dragon-idle.png) | Fire Dragon | 25 / 25 / 10 / 10 / 30 | 25 / 25 / 12 / 12 / 20 | 175 / 80 / 300 | 48 | 50 | 62.4 / 156 | fire 70% | water -25% |

Only Fire Dragon has an integrated combat encounter. Other Dragon growth profiles in metadata are design references. Fire has +70% natural resistance and Water −25%.

## Design and runtime notes

The approved Boulder/Orange line describes higher Armor. At Level 1 it uses the same 8 natural Armor as the other Slimes, with its own growth allocation and Earth/Bind skill. Older “six Dragon classes” refers to design/growth data. The Fire Dragon is the only integrated Dragon encounter. The art source gives dimensions and original pivots, while runtime uses the packed strips and clip anchors.

## Sources

- [src/pixi/enemies.ts](../../src/pixi/enemies.ts)
- [src/pixi/enemyStats.ts](../../src/pixi/enemyStats.ts)
- [src/pixi/enemyNaturalSkills.ts](../../src/pixi/enemyNaturalSkills.ts)
- [src/pixi/rules.ts](../../src/pixi/rules.ts)
- [src/assets/enemies/growth.json](../../src/assets/enemies/growth.json)
- [src/assets/enemies/clips.json](../../src/assets/enemies/clips.json)
- [docs/enemies/enemy-class.md](../../docs/enemies/enemy-class.md)
- [docs/enemies/phase-2b4-species-skills.md](../../docs/enemies/phase-2b4-species-skills.md)
