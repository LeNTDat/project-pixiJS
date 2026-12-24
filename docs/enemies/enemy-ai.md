# Enemy Behavior AI

Design for future implementation. Numerical values are approved V1 defaults subject to future gameplay balancing. Assignments remain configurable. This document defines no runtime entities or new enemy variants.

## Enemy composition

Configure nine components independently. A high-level enemy can still act on instinct. Changing Level or Rank never changes AI Tier automatically.

| Component | Responsibility |
| --- | --- |
| Species | Anatomy, racial characteristics, available animations and natural abilities |
| Class | Combat role and preferred tactics |
| Rank | Power category and rarity |
| Level | Statistical progression |
| AI Tier | Decision capabilities, reaction delay and tactical intelligence |
| Equipment | Weapon actions, bonuses and defensive options |
| Modifiers | Instance-specific effects independent of equipment traits. See [Enemy Rank and Modifiers](enemy-rank.md). |
| Faction | [Allegiances and valid targets](enemy-faction.md) |
| Territory | [Boundaries and alerts](enemy-settlement.md) |

A tier grants permission to consider a tactic. Species, equipment and the current state determine whether the enemy can execute it. A tactical Slime without a compatible guard action cannot block.

## Intelligence tiers

Each tier inherits applicable capabilities from lower tiers. Higher tiers can use the defenses explicitly introduced at Tier 3 and the coordination introduced at Tier 4.

| Tier | New capabilities |
| --- | --- |
| 1 — Instinct | Idle, patrol randomly, detect nearby targets, chase and use basic attacks. Return home after losing the target. No deliberate dodging, blocking, advanced tactics or coordination. |
| 2 — Basic | Choose targets and skills using simple criteria. Select attacks by distance, approach for melee, maintain preferred range, back away when an opponent closes on a ranged attacker and reposition after attacks. |
| 3 — Tactical | Recognize visible preparation, misses and recovery. Choose appropriate attacks, dodge, block with compatible gear, attempt Perfect Block and counter during openings. Manage stamina and mana, reserve resources for defense and retreat at low health. |
| 4 — Advanced | Share targets, recognize vulnerability, exploit visible recovery, flank, encircle, alternate attacks, use available terrain, request help and coordinate offensive and defensive positions to protect ranged and support allies. Mini bosses may use this tier. |
| 5 — Adaptive | Recognize repeated behavior during an encounter. Adjust configurable action weights, positioning and timing, including deliberate delays before commitment. High-ranking warlords and major bosses may use this tier. |

### Initial assignments

These are configurable examples. Choose a specific tier explicitly for each ranged assignment.

| Species | Tier 1 | Tier 2 | Tier 3 | Tier 4 | Tier 5 | Configurable range |
| --- | --- | --- | --- | --- | --- | --- |
| Slime | Normal Slime | Elite Slime | Slime King | — | — | — |
| Goblin | — | Goblin Scout, Goblin Warrior | Goblin Assassin, Goblin Shaman | Goblin Leader | — | Goblin Archer 2–3 |
| Orc | — | Orc Warrior | Orc Berserker, Orc Defender | — | — | Orc Warlord 4–5 |
| Dragon | — | — | Young Dragon | Adult Dragon | Ancient Dragon | — |

## Perception and fairness

Use observable movement, visible attack anticipation, weapon orientation, incoming projectiles, visible guarding, recovery animations, visible status effects and the last known position. Never read keyboard or mouse input, hidden intentions or future actions. An unseen target's location stays at its last observation until another valid sighting. Expire that information using the observing enemy's location memory.

Timestamp each newly perceived cue in simulation time. A response can begin only after the configured delay. Revalidate the threat and action at execution. If the opportunity has passed, let it pass. Never cancel a committed attack without an explicitly supported mechanic. Preserve readable tells, opportunities to punish recovery and a chance for attacks to connect at every tier.

## Initial balance

| Tier | Reaction | Dodge | Block | Perfect Block given block | Counter | Location memory |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 800 ms | 0% | 0% | 0% | 0% | 1 s |
| 2 | 600 ms | 0% | 0% | 0% | 0% | 3 s |
| 3 | 400 ms | 15% | 25% | 5% | 20% | 5 s |
| 4 | 250 ms | 30% | 45% | 15% | 40% | 8 s |
| 5 | 150 ms | 45% | 65% | 25% | 60% | 15 s |

### Defensive opportunities

1. Identify an incoming attack opportunity by attacker, action instance and distinct threat window. Repeated observations of the same swing share one decision, including a decision to do nothing.
2. Check the current state, species restrictions, equipment, animation availability, stamina, mana, cooldowns, distance, facing and status effects. Exclude illegal actions before scoring and recheck at execution.
3. Evaluate defense once per eligible opportunity. Utility AI compares legal options using the equipped weapon, shield availability, incoming attack type, remaining stamina, available dodge space, enemy class, current positioning and defensive capabilities. Treat the tier's Dodge and Block probabilities as configurable decision inputs. Neither action has fixed priority. Select at most one response and allow no defense. For example, limited space can favor blocking, while an unblockable strike excludes blocking. Cache the decision for this opportunity.
4. Only after selecting a valid block, evaluate the conditional Perfect Block chance once. An attempt still requires the correct timing. A failed attempt cannot trigger another defense roll.
5. Evaluate a counter once per qualifying observable opening, such as a missed attack followed by recovery. Respect reaction time, legal transitions and remaining resources. Never reroll decisions per frame or per AI update.

## Decision architecture

### Finite state machine

The state machine owns valid transitions and action commitment. Suggested paths follow.

- **Awareness** — Idle ↔ Patrol → Suspicious → Alert → Chase. When location memory expires, Return to the original position and resume Idle or Patrol.
- **Positioning** — Chase → Approach or Reposition. Retreat when permitted by the tier and circumstances. Reassess range before committing.
- **Offense** — AttackPreparation → Attack → Recovery. After recovery, reassess the target and position. Counter requires an eligible opening and follows the action's commitment rules.
- **Defense** — Guard or Dodge only from a legal state. Exit through the supported release or recovery transition.
- **Reactions** — Hit or Stagger where interruption is permitted. Knockdown → GetUp before returning to normal decisions. Death is terminal.

### Utility AI

Score only legal candidates. Consider target distance, weapon range, health, stamina and mana percentages, available skills, incoming threats, nearby allies, target vulnerability, combat role and environmental restrictions. Class supplies preferences, tier limits tactics and the state machine decides whether a transition is legal. If nothing is eligible, maintain a legal state and reassess later.

### Group coordination

Tiers 4 and 5 share timestamped observations, formation positions, assistance requests and attack timing. Coordinate focus targets, reserve flanking positions and limit simultaneous attackers. Release reservations when an enemy disengages or dies. Shared observations retain their original timestamps and cannot reveal hidden movement.

| Role | Group responsibility |
| --- | --- |
| Defender | Hold the frontline and protect allies |
| Archer | Maintain safe ranged positions |
| Assassin | Flank and seek rear attacks |
| Shaman | Support allies or apply negative effects |
| Leader | Coordinate positioning and stagger attack timing |

### Temporary behavior memory

Tier 5 tracks observed dodge and guard frequency, preferred distance, attack categories, jumps and recurring positions. Keep configurable observation windows, decay rates, repetition thresholds, weight adjustments and limits. Decay evidence over time and clear encounter-specific memory when combat ends. Location memory expires independently. No machine learning is required.

| Repeated observation | Increase preference for |
| --- | --- |
| Rolling behind the enemy | Rear attacks and sweeps |
| Guarding | Guard breakers |
| Ranged attacks | Closing distance |
| Heavy attacks | Dodging and countering during recovery |
| Jumping | Anti-air attacks |
| Rapid melee attacks | Creating distance and area attacks |
| Perfect Blocks | Varying preparation and release timing within supported attack patterns |

Keep adaptations bounded and learnable. Select delayed attacks before commitment, retain visible cues and never bypass reaction delays or action restrictions. If a counter-strategy is unavailable, retain other legal options.

## Decision scheduling

| Simulation context | Decisions per second |
| --- | ---: |
| Outside active area | Suspend unnecessary decisions |
| Distant | 1 |
| Nearby | 5 |
| Alert | 10 |
| Actively fighting | 15–20 |
| Active boss | Up to 30 |

Use the most specific active context. Schedule decisions independently of rendering, animation playback, physics, collision detection, hitbox timing and projectile movement. Stagger work across frames, reuse nearby enemy and target information, cache searches and avoid unnecessary allocations. Suspend inactive enemies where appropriate.

Use elapsed simulation time for reaction deadlines and memory expiry across frame rates. A faster decision cadence must never shorten a delay. When a decision update arrives late, recheck the opportunity without replaying missed rolls.

## Future implementation roadmap

| Stage | Scope |
| --- | --- |
| 1 | Shared state machine, perception, Tier 1 Instinct and Tier 2 Basic |
| 2 | Utility selection, Tier 3 Tactical, resource management, defense and counterattacks |
| 3 | Tier 4 Advanced, group coordination, formations, flanking and role-based behavior |
| 4 | Tier 5 Adaptive, temporary memory, dynamic action weights and boss-specific strategies |

## Stamina-aware decisions

Use [unified Stamina](enemy-stamina.md) and the unrounded percentage of the enemy's own maximum. Apply preferences only within tier capabilities. Keep probabilities, reaction delays and per-opportunity checks unchanged.

| Remaining | Preference |
| --- | --- |
| 75% to 100% inclusive | Pressure, combinations and aggressive attacks |
| 50% to below 75% | Balance offense and defense |
| 25% to below 50% | Manage distance and reduce heavy attacks |
| Above 0% to below 25% | Retreat where permitted, conserve and recover |
| 0% | Respect Exhausted, Stagger or Guard Break according to cause |

1. Instinct can spend the last affordable point and frequently exhaust itself. Resource checks remain mandatory.
2. Basic avoids unaffordable commitments and uses simple recovery.
3. Tactical considers attack costs and reserves resources for a legal defense.
4. Advanced coordinates recovery with nearby allies and adjusts pressure to available resources.
5. Adaptive exploits visible exhaustion cues and can induce spending through legal pressure. Never inspect player inputs, hidden resources, queued moves or future actions.

Use [equipment weight awareness](enemy-equipment-generation.md) once at generation, independently of magical INT. On [item destruction](enemy-equipment-durability.md), invalidate illegal actions immediately and reevaluate existing options.

Check [reserve eligibility and current load](enemy-equipment-generation.md) before switching. Recheck movement, regeneration and dodge cost after a switch or destruction. Exclude disabled actions without changing tier probabilities.
