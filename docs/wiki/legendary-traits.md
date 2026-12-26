# Equipment Traits

[Wiki index](README.md)

Legendary creation attempts a Trait with 30% probability. Conditional rank roll is 65% CT, 30% UT and 5% LT. Empty eligible pools yield no Trait. Eligible LT has 30% seal chance. ACTIVE works immediately, SEALED requires progress, AWAKENED uses the applicable enhanced effect. Only equipped, usable SEALED pieces gain Player progress. Enemy can be tested in all three states; it has no automatic awakening progression. Registry descriptions contain base trigger, values, timer and stack details where provided. Exact hooks and state-dependent values are defined in PowerState.

| ID / name | Rank | Compatible item IDs | Registered trigger / effect and declared limits | Awakening (if sealed) | Player status | Enemy compatibility | Active / Awakened runtime constants |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `CT01` Adventurer | Common | Shared eligible pool | +5% movement speed outside combat. | — | Registered; see effect hook | Supported directly · Shared effect formula | See effect text / event hook |
| `CT02` Recovery | Common | Shared eligible pool | +15% HP regeneration after avoiding damage for 5 seconds. | — | Runtime registry; see effect hooks | Supported directly · Shared effect formula | See effect text / event hook |
| `CT03` Meditation | Common | Shared eligible pool | +15% mana regeneration while stationary. | — | Runtime registry; see effect hooks | Supported directly · Shared effect formula | See effect text / event hook |
| `CT04` Enduring | Common | Shared eligible pool | -15% running stamina consumption. | — | Runtime registry; see effect hooks | Supported directly · Shared effect formula | See effect text / event hook |
| `CT05` Lightweight | Common | Shared eligible pool | -25% weight of this equipment instance. | — | Runtime registry; see effect hooks | Supported directly · Shared effect formula | See effect text / event hook |
| `CT06` Reinforced | Common | Shared eligible pool | -20% durability consumption of this equipment instance. | — | Runtime registry; see effect hooks | Supported since Phase 3.4; wear ×0.8 | See effect text / event hook |
| `CT07` Scavenger | Common | Shared eligible pool | +30% item pickup range. | — | Player ground pickup radius for existing ground items | Deferred · Pickup Phase 4 | See effect text / event hook |
| `CT08` Resilience | Common | Shared eligible pool | -10% negative status duration. | — | Runtime registry; see effect hooks | Supported directly · Shared effect formula | See effect text / event hook |
| `UT01` Last Stand | Uncommon | Shared eligible pool | Reduce incoming damage by 15% below 30% HP. | — | Runtime registry; see effect hooks | Supported directly · Shared effect formula | See effect text / event hook |
| `UT02` Bloodlust | Uncommon | Shared eligible pool | Restore 3% maximum HP on enemy kill. | — | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | See effect text / event hook |
| `UT03` Soul Drain | Uncommon | Shared eligible pool | Restore 5% maximum MP on enemy kill. | — | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | See effect text / event hook |
| `UT04` Adrenaline | Uncommon | Shared eligible pool | Restore 15 stamina after a successful dodge. Cooldown: 5 seconds. | — | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | See effect text / event hook |
| `UT05` Battle Rhythm | Uncommon | Shared eligible pool | Gain 2% attack speed per successful hit. Maximum 5 stacks. Expire after 3 seconds without hitting. | — | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | See effect text / event hook |
| `UT06` Elemental Guard | Uncommon | Shared eligible pool | Gain 15 percentage points of resistance against the received element for 5 seconds. | — | Runtime registry; see effect hooks | Supported directly · Shared effect formula | See effect text / event hook |
| `UT07` Purification | Uncommon | Shared eligible pool | 15% chance to cleanse a newly applied negative status. Cooldown: 20 seconds. | — | Runtime registry; see effect hooks | Supported directly · Shared effect formula | See effect text / event hook |
| `LT01` Phantom Slash | Legendary | `melee_1h` | Final combo hit creates a phantom slash dealing 60% damage. | slime × 1000 | Runtime registry; see effect hooks | Deferred · Thiếu combo Enemy có mốc kết thúc được duyệt | 0.6 / 0.75 |
| `LT02` Sword Master | Legendary | `melee_1h` | Gain 5% attack speed per hit, maximum 5 stacks, expire after 3 seconds. | combo × 200 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.05 / 0.0625 |
| `LT03` Armor Breaker | Legendary | `hammer` | Reduce target armor by 5% per hit for 5 seconds, maximum 5 stacks. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.05 / 0.0625 |
| `LT04` Thunder Strike | Legendary | `hammer` | Every fourth successful hit calls down lightning. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.6 / 0.75 |
| `LT05` Bone Crusher | Legendary | `mace` | +40% damage against crowd-controlled targets. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 0.4 / 0.5 |
| `LT06` Concussion | Legendary | `mace` | Critical hits create a small shockwave and additional Trembling buildup. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.3 / 0.375 |
| `LT07` Executioner | Legendary | `axe` | +50% damage against targets below 25% HP. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 0.5 / 0.625 |
| `LT08` Berserker | Legendary | `axe` | +5% physical damage per 10% missing HP. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 0.05 / 0.0625 |
| `LT09` Backstab | Legendary | `dagger` | +75% damage when attacking from behind. | behind × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.75 / 0.94 |
| `LT10` Venom Fang | Legendary | `dagger` | Apply Poison buildup and deal 25% additional dagger damage against poisoned targets. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.25 / 0.3125; 0 / 25 |
| `LT11` Flow State | Legendary | `fist` (no registered item for this key) | Consecutive hits reduce stamina consumption up to 50%. | hit × 500 | Profile-only compatibility; fist has no item | Supported via Enemy adapter · Shared effect formula | 0.1 / 0.125 |
| `LT12` Iron Palm | Legendary | `fist` (no registered item for this key) | Final combo hit creates powerful knockback and terrain collision damage where supported. | hit × 500 | Profile-only; fist has no item. Runtime final-hit push hook exists; terrain collision damage unavailable | Deferred · Combo và va chạm địa hình | 45 / 56 |
| `LT13` Hundred Strikes | Legendary | `cestus` | Every fifth hit generates 3 phantom punches, each dealing 30% damage. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.3 / 0.375 |
| `LT14` Counter Punch | Legendary | `cestus` | Successful dodge or perfect block doubles the next punch damage. | dodge × 300 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 1 / 1.25 |
| `LT15` Shadow Dance | Legendary | `dual_dagger` | Successful dodge creates a clone that repeats the next combo at 50% damage. | dodge × 300 | Runtime registry; see effect hooks | Deferred · Thiếu combo Enemy có mốc kết thúc được duyệt | 0.5 / 0.625 |
| `LT16` Twin Fang | Legendary | `dual_dagger` | Alternate Poison and Slow buildup. Deal 35% additional damage against targets suffering both effects. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.35 / 0.44 |
| `LT17` Moon Cleaver | Legendary | `melee_2h` | Final combo slash launches a piercing sword wave. | orc × 300 | Runtime registry; see effect hooks | Deferred · Thiếu combo Enemy có mốc kết thúc được duyệt | 0.6 / 0.75 |
| `LT18` Unstoppable | Legendary | `melee_2h` | During committed swings, prevent Knockback and Overbalance and reduce incoming damage by 30%. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 0.3 / 0.375 |
| `LT19` Earthquake | Legendary | `great_hammer` | Final attack creates ground shockwaves with Overbalance buildup. | hit × 500 | Runtime registry; see effect hooks | Deferred · Thiếu combo Enemy có mốc kết thúc được duyệt | 0.5 / 0.625 |
| `LT20` Titan's Judgment | Legendary | `great_hammer` | Additional damage based on target maximum HP. Apply configurable boss damage caps. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.02 / 0.025 |
| `LT21` Whirlwind | Legendary | `great_axe` | Final combo performs a 360-degree attack. | combo × 200 | Runtime registry; see effect hooks | Deferred · Thiếu combo Enemy có mốc kết thúc được duyệt | 0.6 / 0.75 |
| `LT22` Blood Harvest | Legendary | `great_axe` | Restore 8% HP and 15% stamina on kill. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.08 / 0.1; 0.15 / 0.19 |
| `LT23` Impale | Legendary | `spear` | Thrusts pierce multiple aligned enemies. | hit × 500 | Player multi-target hooks with eligible nearby targets | Unavailable in current Enemy encounters · Only one hostile target in Enemy arena | See effect text / event hook |
| `LT24` Dragon's Reach | Legendary | `spear` | +60% damage when hitting with the spear tip. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.6 / 0.75 |
| `LT25` Sweeping Death | Legendary | `polearm` | Hitting two or more enemies creates a reverse sweep. | hit × 500 | Player multi-target hooks with eligible nearby targets | Unavailable in current Enemy encounters · Only one hostile target in Enemy arena | 0.6 / 0.75 |
| `LT26` Guardian's Zone | Legendary | `polearm` | Automatically counterattack enemies entering reach. Cooldown: 5 seconds per target. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 1 / 1.25 |
| `LT27` Multishot | Legendary | `bow` | Fire two additional arrows at 40% damage each. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.4 / 0.5 |
| `LT28` Hawkeye | Legendary | `bow` | Increase arrow damage with travel distance, maximum +100%. | distance × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 300 / 240 |
| `LT29` Piercing Bolt | Legendary | `crossbow` | Pierce up to 3 targets and ignore 30% armor. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.3 / 0.375 |
| `LT30` Repeater | Legendary | `crossbow` | Fire 3 shots before reloading. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0 / 0.25 |
| `LT31` Ricochet | Legendary | `shuriken` | Bounce to 3 nearby targets. Reduce damage by 20% per bounce. | hit × 500 | Player multi-target hooks with eligible nearby targets | Unavailable in current Enemy encounters · Only one hostile target in Enemy arena | See effect text / event hook |
| `LT32` Returning Blade | Legendary | `shuriken` | Return to the player and deal 60% damage during the return path. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.6 / 0.75 |
| `LT33` Arcane Echo | Legendary | `wand` | Every third cast repeats without additional mana cost. | cast × 300 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 1 / 1.25 |
| `LT34` Elemental Roulette | Legendary | `wand` | Add one random existing element per attack. | cast × 300 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.2 / 0.25 |
| `LT35` Mana Siphon | Legendary | `staff_1h` | Restore 3% maximum MP when hitting a debuffed target. Cooldown: 1 second. | cast × 300 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.03 / 0.0375 |
| `LT36` Spell Chain | Legendary | `staff_1h` | Spell projectiles chain to two additional targets at 60% damage. | cast × 300 | Player multi-target hooks with eligible nearby targets | Unavailable in current Enemy encounters · Only one hostile target in Enemy arena | See effect text / event hook |
| `LT37` Cataclysm | Legendary | `staff` | Every fifth cast creates an elemental explosion. | elemental × 100000 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 1 / 1.25 |
| `LT38` Overcharge | Legendary | `staff` | Hold attack to charge up to +150% damage and +100% mana cost. | cast × 300 | Runtime registry; see effect hooks | Deferred · Không có action charge Enemy | 1.5 / 1.875 |
| `LT39` Arcane Satellite | Legendary | `orb` | Summon three orbiting magic spheres that attack nearby enemies. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.2 / 0.25 |
| `LT40` Elemental Resonance | Legendary | `orb` | 25% chance to create an explosion matching the damage element. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.25 / 0.3125 |
| `LT41` Mana Barrier | Legendary | `spellbook` | Below 30% HP, use available mana to absorb up to 50% of incoming damage. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 0.5 / 0.625 |
| `LT42` Forbidden Knowledge | Legendary | `spellbook` | Every sixth spell is free and deals +50% damage. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.5 / 0.625 |
| `LT43` Mirror Guard | Legendary | `shield` | Perfect Block reflects incoming projectiles. | perfect × 200 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 1 / 1.25 |
| `LT44` Shield Bash | Legendary | `shield` | Perfect Block creates a frontal shockwave with knockback and Overbalance buildup. | perfect × 200 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 30 / 38 |
| `LT45` Fortress | Legendary | `big_shield` | After guarding for 2 seconds, reduce guard stamina cost by 50% and prevent Knockback. | block × 250 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 0.5 / 0.625 |
| `LT46` Retribution | Legendary | `big_shield` | Store 30% of blocked damage and release it when guarding ends. Apply a configurable cap. | block × 250 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.3 / 0.375 |
| `LT47` Rain of Arrows | Legendary | `arrow_quiver` | Every sixth successful arrow hit summons arrow rain. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.25 / 0.3125 |
| `LT48` Spirit Arrow | Legendary | `arrow_quiver` | 25% chance to create a homing spirit arrow. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.5 / 0.625 |
| `LT49` Explosive Bolt | Legendary | `bolt_quiver` | Every fourth bolt explodes on impact. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.6 / 0.75 |
| `LT50` Hunter's Mark | Legendary | `bolt_quiver` | Consecutive hits against the same target gain 10% damage, maximum 4 stacks. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.1 / 0.125 |
| `LT51` Clear Mind | Legendary | `Head` | Immunity to Blind and Confuse. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 0 / 0.1 |
| `LT52` Third Eye | Legendary | `Head` | Reveal a weak point every 8 seconds. The next hit against that target deals +60% damage. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.6 / 0.75 |
| `LT53` Second Life | Legendary | `Chest` | Survive lethal damage at 1 HP. Gain 2 seconds of invulnerability. Cooldown: 180 seconds. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 2000 / 2500 |
| `LT54` Thorn Armor | Legendary | `Chest` | Reflect 20% of received melee damage. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.2 / 0.25 |
| `LT55` Unshakable | Legendary | `Legs` | Immunity to Overbalance and 50% less Knockback. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 0.5 / 0.625 |
| `LT56` Endurance | Legendary | `Legs` | Double stamina regeneration below 25% stamina. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 1 / 1.25 |
| `LT57` Ghost Step | Legendary | `Feet` | Roll through enemies and increase roll distance by 30%. | dodge × 300 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 0.3 / 0.375 |
| `LT58` Wind Walker | Legendary | `Feet` | After running for 3 seconds, gain 25% run speed and reduce running stamina consumption by 50%. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 0.25 / 0.32 |
| `LT59` Quick Hands | Legendary | `Hands` | Reduce reload, bow draw and spell preparation duration by 30%. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 0.3 / 0.375 |
| `LT60` Combo Master | Legendary | `Hands` | Completing a melee combo increases the next combo opening hit damage by 50%. | combo × 200 | Runtime registry; see effect hooks | Deferred · Thiếu combo Enemy có mốc kết thúc được duyệt | 0.5 / 0.625 |
| `LT61` Blood Pact | Legendary | `Ring` | Substitute missing mana with HP. This effect cannot kill the player. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 1 / 0.75 |
| `LT62` Ring of Momentum | Legendary | `Ring` | Gain 5% movement and attack speed on kill for 8 seconds, maximum 5 stacks. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.05 / 0.0625 |
| `LT63` Elemental Adaptation | Legendary | `Necklace` | Gain 30 percentage points of matching elemental resistance for 5 seconds after taking elemental damage. | hit × 500 | Runtime registry; see effect hooks | Supported directly · Shared effect formula | 30 / 38 |
| `LT64` Soul Collector | Legendary | `Necklace` | Collect souls on kill. At 10 souls restore 20% HP, MP and stamina. | hit × 500 | Runtime registry; see effect hooks | Supported via Enemy adapter · Shared effect formula | 0.2 / 0.25 |

## Understanding the numeric pairs

The rightmost column lists explicit Active/Awakened pairs used by runtime hooks. Fractions are multipliers or probabilities where the effect says so; timer arguments are milliseconds and distance arguments are logical pixels. Multiple pairs mean separate hooks and their units depend on purpose. See the effect description and linked implementations. Player Scavenger already adjusts the range for ground items; the Enemy pickup path is still deferred. The fixed Fist profile does not provide a droppable, equippable item for its exclusive Trait pool.

## Sources

- [src/pixi/content.ts](../../src/pixi/content.ts)
- [src/pixi/legend.ts](../../src/pixi/legend.ts)
- [src/pixi/powers.ts](../../src/pixi/powers.ts)
- [src/pixi/enemyPowers.ts](../../src/pixi/enemyPowers.ts)
- [src/pixi/equipmentData.ts](../../src/pixi/equipmentData.ts)
- [src/pixi/encounter.ts](../../src/pixi/encounter.ts)
- [src/pixi/inventory.ts](../../src/pixi/inventory.ts)
- [src/pixi/groupHits.ts](../../src/pixi/groupHits.ts)
- [src/pixi/ground.ts](../../src/pixi/ground.ts)
- [src/pixi/character.ts](../../src/pixi/character.ts)
- [docs/traits.md](../../docs/traits.md)
- [docs/enemies/phase-3.3-equipment-effects.md](../../docs/enemies/phase-3.3-equipment-effects.md)
- [docs/enemies/phase-3.4-durability-weight.md](../../docs/enemies/phase-3.4-durability-weight.md)
