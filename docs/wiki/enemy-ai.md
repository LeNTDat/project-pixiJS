# Enemy AI Tiers

[Wiki index](README.md)

| Tier | Reaction delay ms | Dodge gate | Block gate | Perfect given Block | Counter gate | Target memory ms | Stamina reserve | Reserve gear gate | Weight awareness gate | Behavior |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Instinct | 800 | 0% | 0% | 0% | 0% | 1000 | 0 | 0% | 0% | Patrol, detect, chase, basic attack and return |
| 2 Basic | 600 | 0% | 0% | 0% | 0% | 3000 | 0 | 0% | 30% | Cautious range control and simple skill choices |
| 3 Tactical | 400 | 15% | 25% | 5% | 20% | 5000 | 20 | 30% | 60% | Threat responses, limited defense, reserve switching, tactical recovery |
| 4 Advanced | 250 | 30% | 45% | 15% | 40% | 8000 | 25 | 60% | 85% | Coordinated flanking, protection, repositioning and extended utility |
| 5 Adaptive | 150 | 45% | 65% | 25% | 60% | 15000 | 25 | 90% | 100% | Repeated visible behavior informs reactions and loadout decisions |

| System | Current rules |
| --- | --- |
| Defense | Probabilities gate legal candidates. One response wins utility selection. Block requires a compatible shield/guard clip, time and resources. Dodge checks space, stamina, lockdown and Living Fortress. Lead values: block 90 ms; perfect 20 ms; dodge 100 ms. |
| Pursuit | Detection defaults to 310 logical px; Dragon uses at least 520. Leash, visibility, last-seen state and memory expiry drive disengagement, return and reacquisition. |
| Resources | A committed action revalidates state and pays its actual cost. Skills must pass Mana/Stamina gates or a valid equipment payment exception. Ranged builds try to maintain their firing lane. |
| Group coordination | Nearby radius 280 px. Slimes use natural spacing; humanoid coordination adds roles, ally cover and flanking context. Group need not contain every role. Dragon is independent. |
| Adaptive memory | Tier 5 weighs repeated visible actions; window 12000 ms, capacity 24, repetition threshold 3. No input reading. |
| Equipment switching | Tier 3+, ready, legal state and compatible reserve. Triggered by tactical range, destroyed main hand or higher-tier resource/guard and repeated-behavior decisions. 500 ms with 250 ms commit and 5 s cooldown. |
| Weight awareness | Conditional gate chooses load correction when applicable. Carry burden still applies even when AI fails to recognize excess load. |
| Equipment effects | Passive triggers run through damage/resource rules. Active Resonance from Tier 2 requires live visible target, resources, appropriate range and safe action state. |

Reaction delay, candidate roll, winning action and observed combat frequency are separate measurements. Weight and reserve percentages are generation/recognition gates. See [classes](enemy-classes.md) for roles.

## Sources

- [src/pixi/enemyAI.ts](../../src/pixi/enemyAI.ts)
- [src/pixi/enemies.ts](../../src/pixi/enemies.ts)
- [src/pixi/enemyGroups.ts](../../src/pixi/enemyGroups.ts)
- [src/pixi/enemyEquipment.ts](../../src/pixi/enemyEquipment.ts)
- [src/pixi/enemyPowers.ts](../../src/pixi/enemyPowers.ts)
- [src/pixi/powers.ts](../../src/pixi/powers.ts)
- [docs/enemies/enemy-ai.md](../../docs/enemies/enemy-ai.md)
- [docs/enemies/phase-2c-group-coordination.md](../../docs/enemies/phase-2c-group-coordination.md)
- [docs/enemies/phase-3.4-durability-weight.md](../../docs/enemies/phase-3.4-durability-weight.md)
