# Phase 2B.3

35 Class Skill can execute for both Goblin and Orc with the appropriate loadout. Taunt is registered and checks eligibility. The current arena has no hostile AI target that can switch aggro to a Defender. As approved, it rejects the cast here without spending resources or starting a cooldown.

Combat uses the approved resource costs, cooldowns, damage multipliers and Phase 2B.2 timing. The renderer uses authored clips and effect sheets. The 31 additional runtime loadout atlases derive from the existing native Aseprite rig. Export and editable sources remain in Pixel_art_agent. The two Great Sword clips use the correct weapon and the Berserker Rage clip uses Great Axe.

The AI considers compatible skills during ordinary decision ticks and preserves basic attacks and defense. Normal enemies retain their previous automatic behavior. Manual tests can use any rank. Rank-specific slot allocation is still a separate design decision. Support considers living allies of the same species within this arena. Multi Shot deduplicates its arrows and Piercing Arrow has only one hostile target to hit in the current arena. No forced targeting of the player was added.

## Developer Skill Inspector

Open /dashboard?enemy-lab in development. Pick a class preset or spawn a matching loadout. Select an enemy with Inspector, then open Humanoid Skills. The section displays compatibility, costs, range, timing, hit windows, current animation frame, active target, cooldown and rejection reason. The controls can pause AI, enable skills, modify test resources, set elements, simulate crossbow reload, wound an ally, interrupt and optionally bypass costs or cooldown. Bypass switches are manual and still require a safe compatible cast.

## Skill matrix

| Skill ID | MP | ST | Cooldown s | Damage multiplier per hit | Runtime status |
| --- | ---: | ---: | ---: | ---: | --- |
| warrior.power_strike | 0 | 14 | 5 | 1.3 | Goblin and Orc cast verified |
| warrior.shield_bash | 0 | 12 | 6 | 0.65 | Goblin and Orc cast verified |
| warrior.battle_cry | 8 | 6 | 12 | 0 | Goblin and Orc cast verified |
| defender.taunt | 6 | 6 | 10 | 0 | Conditional: no hostile AI target in current arena |
| defender.shield_wall | 0 | 10 | 10 | 0 | Goblin and Orc cast verified |
| defender.protective_stance | 8 | 8 | 12 | 0 | Goblin and Orc cast verified |
| berserker.rage | 0 | 10 | 12 | 0 | Goblin and Orc cast verified |
| berserker.whirlwind | 0 | 24 | 9 | 0.45 | Goblin and Orc cast verified |
| berserker.earth_splitter | 0 | 24 | 10 | 1.35 | Goblin and Orc cast verified |
| knight.heavy_cleave | 0 | 20 | 7 | 1.25 | Goblin and Orc cast verified |
| knight.charge | 0 | 20 | 9 | 1.05 | Goblin and Orc cast verified |
| knight.execution | 0 | 22 | 12 | 1.15 | Goblin and Orc cast verified |
| spearman.piercing_thrust | 0 | 12 | 5 | 1.15 | Goblin and Orc cast verified |
| spearman.sweeping_strike | 0 | 17 | 7 | 1.1 | Goblin and Orc cast verified |
| spearman.impale | 0 | 19 | 8 | 1.35 | Goblin and Orc cast verified |
| rogue.quick_stab | 0 | 8 | 4 | 1 | Goblin and Orc cast verified |
| rogue.throwing_blade | 0 | 8 | 5 | 1 | Goblin and Orc cast verified |
| rogue.retreat | 0 | 14 | 8 | 0 | Goblin and Orc cast verified |
| assassin.stealth | 8 | 6 | 12 | 0 | Goblin and Orc cast verified |
| assassin.backstab | 0 | 10 | 6 | 1.45 | Goblin and Orc cast verified |
| assassin.shadow_strike | 0 | 18 | 9 | 1.2 | Goblin and Orc cast verified |
| brawler.rapid_punch | 0 | 16 | 7 | 0.4 | Goblin and Orc cast verified |
| brawler.uppercut | 0 | 12 | 6 | 1.15 | Goblin and Orc cast verified |
| brawler.crushing_blow | 0 | 20 | 8 | 1.4 | Goblin and Orc cast verified |
| archer.multi_shot | 0 | 14 | 8 | 0.85 | Goblin and Orc cast verified |
| archer.piercing_arrow | 0 | 12 | 7 | 1.1 | Goblin and Orc cast verified |
| archer.quick_escape | 0 | 16 | 9 | 0 | Goblin and Orc cast verified |
| marksman.power_shot | 0 | 10 | 7 | 1.35 | Goblin and Orc cast verified |
| marksman.rapid_reload | 0 | 4 | 9 | 0 | Goblin and Orc cast verified |
| marksman.explosive_bolt | 0 | 14 | 10 | 1.1 | Goblin and Orc cast verified |
| mage.elemental_bolt | 8 | 0 | 5 | 1.05 | Goblin and Orc cast verified |
| mage.arcane_barrier | 12 | 0 | 12 | 0 | Goblin and Orc cast verified |
| mage.elemental_burst | 14 | 0 | 10 | 1.2 | Goblin and Orc cast verified |
| shaman.healing | 12 | 0 | 12 | 0 | Goblin and Orc cast verified |
| shaman.empower | 10 | 0 | 12 | 0 | Goblin and Orc cast verified |
| shaman.curse | 10 | 0 | 10 | 0 | Goblin and Orc cast verified |

## Verification

256 automated tests passed. Coverage includes registration, clip timing, resource spending, cancellation, independent cooldowns and all 36 Skill IDs across both species. Chrome opened Developer Skill Inspector and ran 70 eligible casts across the two species. Both Taunt requests rejected with the expected reason. A separate browser run clicked the Inspector Cast button and confirmed that a seeded normal player save stayed unchanged. A separate Chrome run checked actual damage for Shield Bash, Rapid Punch, Explosive Bolt, Elemental Bolt and Elemental Burst, plus reload, Healing and Curse. These are programmatic gameplay checks. They do not constitute a visual review of every pose or VFX frame.

A 1280×720 headless Chrome run with 1, 5, 10 and 20 live mixed enemies measured requestAnimationFrame intervals. Median 6.9–7.0 ms and p95 7.0–7.1 ms across the four short samples. Damage to the player was disabled. This measurement does not isolate CPU/GPU costs or cover all possible simultaneous effects. TypeScript and production build passed. The production bundle does not contain the Developer Skill Inspector controls.

## Duyệt hình cuối Phase 2B.3

[Ảnh từ scene game](skill-visual-review/README.md) ghi 35 Skill trên cả Orc và Goblin ở ba mốc: cảnh báo, thi triển và cuối recovery. Whirlwind và Rapid Punch có thêm ảnh cho từng nhịp 350, 500 và 650 ms. Các caster được tách vị trí trong ảnh để dễ thấy pose. Taunt giữ điều kiện đã duyệt và bị từ chối đúng lý do trong arena này.

Đã sửa hướng cảnh báo Retreat, màu cảnh báo Curse, tâm VFX của phép hỗ trợ và phép vùng, hướng hiệu ứng tại đầu vũ khí, điểm phát hiệu ứng tay phụ của Rapid Punch và vị trí nổ của Explosive Bolt. Shield Wall giữ pose thủ sau khi kết thúc clip vào thế, cho đến khi hết hiệu lực hoặc vỡ thủ.

Cảnh 10 Enemy cast đồng thời có bật sát thương lên Player. Sau recovery, danh sách cast, đạn, sự kiện va chạm và sprite VFX của Enemy trở về rỗng. Ngắt riêng Power Shot trước lúc bắn cũng không để lại đạn hoặc VFX. Chạy lại toàn bộ có 257 test đạt và production build đạt.
