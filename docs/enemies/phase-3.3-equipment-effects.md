# Phase 3.3 — Enemy Legendary Traits, Set Bonuses và Hidden Resonance

Dùng **PowerState** hiện có với adapter riêng cho từng Enemy. Player tiếp tục dùng cùng registry, công thức và luồng sự kiện hiện tại. Enemy có host riêng cho HP, Mana, Stamina, trạng thái và mục tiêu. Echo đi qua damage resolver với nhãn secondary và không phát lại trigger on-hit của nguồn. Hiệu ứng theo sát thương lấy lượng HP thực mất ở đòn chính. Thời gian chờ dùng khóa hiệu ứng trên owner, vì vậy chuyển giữa hai món cùng hiệu ứng dùng chung cooldown thay vì cấp thêm lượt proc. Hồi sinh xử lý trước khi Enemy phát sự kiện chết hoặc bị dọn khỏi encounter.

## Trait và vòng đời trang bị

- Audit đủ 79 Trait đã đăng ký trong catalog, gồm 8 Common, 7 Uncommon và 64 Legendary. Bảng dưới phân loại theo ngữ cảnh Enemy hiện tại. Tại Phase 3.3 có 14 Trait hoãn hoặc nằm ngoài ngữ cảnh. Phase 3.4 đã bổ sung CT06. Các dòng dùng adapter vẫn theo hiệu ứng đã có trong runtime. Không bổ sung Trait hoặc thay bảng xác suất.
- ACTIVE và AWAKENED sử dụng giá trị tương ứng của registry. SEALED vẫn giữ nguyên state và bonus nền của item, với hiệu ứng Trait bị khóa. Enemy chưa tự tiến triển awakening. Developer Enemy Library có thể gán state để thử.
- Các ô đang mặc dùng `inventory.bonuses` và `legend.aggregate`. Set đếm theo định nghĩa mảnh riêng biệt. Reserve không cộng stat hoặc ngưỡng Set. Tự sửa Set tái sử dụng chu kỳ 30 giây từ inventory, giữ ID. Wear và phá hủy chưa được tích hợp.
- Mốc đổi bộ vẫn 500 ms, commit 250 ms, cooldown 5.000 ms. Commit cập nhật bonus, Skill, Set và Resonance. Thay đồ giữ HP, Mana và Stamina trong trần mới. Cooldown thuộc runtime của Enemy và giữ qua chuyển đồ, kể cả khi mất eligibility. Đạn đã phát giữ sát thương launch. Khi revision trang bị đã đổi, đạn cũ không kích hoạt hiệu ứng của bộ mới.
- Hồi sinh không spawn lại actor. The Undying King khôi phục nửa HP và đầy Stamina với cooldown 300 giây, có giới hạn một lần trên cùng Boss hoặc Mini Boss. Second Life giữ 1 HP, dùng cooldown 180 giây và thời gian bảo hộ theo Trait state. Test kiểm tra bỏ vật phẩm sau proc gỡ bảo hộ có điều kiện và giữ cooldown.

## Set, Resonance và AI

Tất cả 15 Set dùng ngưỡng và công thức hiện có. Các hiệu ứng cần kết thúc combo hoặc nhiều mục tiêu thù địch vẫn bị giới hạn bởi những hệ thống hiện có của Enemy. Ví dụ mốc kết thúc combo của Dragon Breath trong Set 15 không được giả định từ một đòn thường. Công thức Rank áp trên phần tự nhiên. Stat đồ và hệ số Set được tính theo thứ tự riêng, rồi đến Enemy Modifier.

| Resonance | Kích hoạt | Cooldown |
| --- | --- | ---: |
| The Undying King | Đòn chí tử hợp lệ | 300 s |
| Genesis | Quyết định AI và đủ 50% Mana tối đa | 120 s |
| Living Fortress | Quyết định AI trong cự ly phòng thủ | 90 s |
| Shadow Requiem | Quyết định AI trong tầm và đủ 30 Stamina | 60 s |
| Elemental Sanctuary | HP rơi dưới ngưỡng đã duyệt, có đủ mảnh | 75 s |

Tier 1 vẫn có passive. Tier 2 trở lên xét active tại nhịp quyết định AI, đọc cự ly đã quan sát và giữ các điều kiện commit, trạng thái và tài nguyên. Tier 3 xét lượng HP khi phòng thủ. Tier 4 trở lên tránh channel Genesis ở cự ly quá gần. Tier 5 dùng cùng tiêu chuẩn phòng thủ và quan sát gồng đỡ lặp lại. Chưa có utility riêng theo Tier 5 cho mọi Resonance. Taunt vẫn giữ luật hiện tại.

Các modifier EM01–EM06 áp trên đòn hợp lệ, gồm sát thương vật lý, chí mạng, HP thấp, hút máu thực, xuyên giáp và nhịp hit thứ năm. EM07–EM12 xử lý Armor, HP, Stamina/hồi Stamina, hồi HP sau delay, kháng và phản sát thương. EM13–EM18 thêm kênh nguyên tố qua pipeline buildup hiện có. Mỗi ID được xét một lần. Kiểm thử stat tách trực tiếp nhóm phòng thủ và trình duyệt dùng cả 18 ID qua các lượt stress. Chưa có phép đo tách từng cặp Trait × Modifier trong gameplay.

## Ma trận Trait

| ID | Trait | Phân loại | Điều kiện triển khai hoặc phụ thuộc |
| --- | --- | --- | --- |
| CT01 | Adventurer | Tương thích trực tiếp | Dùng công thức hiện có |
| CT02 | Recovery | Tương thích trực tiếp | Dùng công thức hiện có |
| CT03 | Meditation | Tương thích trực tiếp | Dùng công thức hiện có |
| CT04 | Enduring | Tương thích trực tiếp | Dùng công thức hiện có |
| CT05 | Lightweight | Tương thích trực tiếp | Dùng công thức hiện có |
| CT06 | Reinforced | Đã triển khai ở Phase 3.4 | Áp ×0,8 qua consume của inventory khi Trait hoạt động |
| CT07 | Scavenger | Hoãn do phụ thuộc | Pickup Phase 4 |
| CT08 | Resilience | Tương thích trực tiếp | Dùng công thức hiện có |
| UT01 | Last Stand | Tương thích trực tiếp | Dùng công thức hiện có |
| UT02 | Bloodlust | Tương thích qua adapter | Dùng công thức hiện có |
| UT03 | Soul Drain | Tương thích qua adapter | Dùng công thức hiện có |
| UT04 | Adrenaline | Tương thích qua adapter | Dùng công thức hiện có |
| UT05 | Battle Rhythm | Tương thích qua adapter | Dùng công thức hiện có |
| UT06 | Elemental Guard | Tương thích trực tiếp | Dùng công thức hiện có |
| UT07 | Purification | Tương thích trực tiếp | Dùng công thức hiện có |
| LT01 | Phantom Slash | Hoãn do phụ thuộc | Thiếu combo Enemy có mốc kết thúc được duyệt |
| LT02 | Sword Master | Tương thích qua adapter | Dùng công thức hiện có |
| LT03 | Armor Breaker | Tương thích qua adapter | Dùng công thức hiện có |
| LT04 | Thunder Strike | Tương thích qua adapter | Dùng công thức hiện có |
| LT05 | Bone Crusher | Tương thích trực tiếp | Dùng công thức hiện có |
| LT06 | Concussion | Tương thích qua adapter | Dùng công thức hiện có |
| LT07 | Executioner | Tương thích trực tiếp | Dùng công thức hiện có |
| LT08 | Berserker | Tương thích trực tiếp | Dùng công thức hiện có |
| LT09 | Backstab | Tương thích qua adapter | Dùng công thức hiện có |
| LT10 | Venom Fang | Tương thích qua adapter | Dùng công thức hiện có |
| LT11 | Flow State | Tương thích qua adapter | Dùng công thức hiện có |
| LT12 | Iron Palm | Hoãn do phụ thuộc | Combo và va chạm địa hình |
| LT13 | Hundred Strikes | Tương thích qua adapter | Dùng công thức hiện có |
| LT14 | Counter Punch | Tương thích qua adapter | Dùng công thức hiện có |
| LT15 | Shadow Dance | Hoãn do phụ thuộc | Thiếu combo Enemy có mốc kết thúc được duyệt |
| LT16 | Twin Fang | Tương thích qua adapter | Dùng công thức hiện có |
| LT17 | Moon Cleaver | Hoãn do phụ thuộc | Thiếu combo Enemy có mốc kết thúc được duyệt |
| LT18 | Unstoppable | Tương thích trực tiếp | Dùng công thức hiện có |
| LT19 | Earthquake | Hoãn do phụ thuộc | Thiếu combo Enemy có mốc kết thúc được duyệt |
| LT20 | Titan's Judgment | Tương thích qua adapter | Dùng công thức hiện có |
| LT21 | Whirlwind | Hoãn do phụ thuộc | Thiếu combo Enemy có mốc kết thúc được duyệt |
| LT22 | Blood Harvest | Tương thích qua adapter | Dùng công thức hiện có |
| LT23 | Impale | Ngoài ngữ cảnh hiện tại | Arena chỉ có Player là mục tiêu địch |
| LT24 | Dragon's Reach | Tương thích qua adapter | Dùng công thức hiện có |
| LT25 | Sweeping Death | Ngoài ngữ cảnh hiện tại | Arena chỉ có Player là mục tiêu địch |
| LT26 | Guardian's Zone | Tương thích qua adapter | Dùng công thức hiện có |
| LT27 | Multishot | Tương thích qua adapter | Dùng công thức hiện có |
| LT28 | Hawkeye | Tương thích qua adapter | Dùng công thức hiện có |
| LT29 | Piercing Bolt | Tương thích qua adapter | Dùng công thức hiện có |
| LT30 | Repeater | Tương thích qua adapter | Dùng công thức hiện có |
| LT31 | Ricochet | Ngoài ngữ cảnh hiện tại | Arena chỉ có Player là mục tiêu địch |
| LT32 | Returning Blade | Tương thích qua adapter | Dùng công thức hiện có |
| LT33 | Arcane Echo | Tương thích qua adapter | Dùng công thức hiện có |
| LT34 | Elemental Roulette | Tương thích qua adapter | Dùng công thức hiện có |
| LT35 | Mana Siphon | Tương thích qua adapter | Dùng công thức hiện có |
| LT36 | Spell Chain | Ngoài ngữ cảnh hiện tại | Arena chỉ có Player là mục tiêu địch |
| LT37 | Cataclysm | Tương thích qua adapter | Dùng công thức hiện có |
| LT38 | Overcharge | Hoãn do phụ thuộc | Không có action charge Enemy |
| LT39 | Arcane Satellite | Tương thích qua adapter | Dùng công thức hiện có |
| LT40 | Elemental Resonance | Tương thích qua adapter | Dùng công thức hiện có |
| LT41 | Mana Barrier | Tương thích trực tiếp | Dùng công thức hiện có |
| LT42 | Forbidden Knowledge | Tương thích qua adapter | Dùng công thức hiện có |
| LT43 | Mirror Guard | Tương thích qua adapter | Dùng công thức hiện có |
| LT44 | Shield Bash | Tương thích qua adapter | Dùng công thức hiện có |
| LT45 | Fortress | Tương thích trực tiếp | Dùng công thức hiện có |
| LT46 | Retribution | Tương thích qua adapter | Dùng công thức hiện có |
| LT47 | Rain of Arrows | Tương thích qua adapter | Dùng công thức hiện có |
| LT48 | Spirit Arrow | Tương thích qua adapter | Dùng công thức hiện có |
| LT49 | Explosive Bolt | Tương thích qua adapter | Dùng công thức hiện có |
| LT50 | Hunter's Mark | Tương thích qua adapter | Dùng công thức hiện có |
| LT51 | Clear Mind | Tương thích trực tiếp | Dùng công thức hiện có |
| LT52 | Third Eye | Tương thích qua adapter | Dùng công thức hiện có |
| LT53 | Second Life | Tương thích trực tiếp | Dùng công thức hiện có |
| LT54 | Thorn Armor | Tương thích qua adapter | Dùng công thức hiện có |
| LT55 | Unshakable | Tương thích trực tiếp | Dùng công thức hiện có |
| LT56 | Endurance | Tương thích trực tiếp | Dùng công thức hiện có |
| LT57 | Ghost Step | Tương thích trực tiếp | Dùng công thức hiện có |
| LT58 | Wind Walker | Tương thích trực tiếp | Dùng công thức hiện có |
| LT59 | Quick Hands | Tương thích trực tiếp | Dùng công thức hiện có |
| LT60 | Combo Master | Hoãn do phụ thuộc | Thiếu combo Enemy có mốc kết thúc được duyệt |
| LT61 | Blood Pact | Tương thích trực tiếp | Dùng công thức hiện có |
| LT62 | Ring of Momentum | Tương thích qua adapter | Dùng công thức hiện có |
| LT63 | Elemental Adaptation | Tương thích trực tiếp | Dùng công thức hiện có |
| LT64 | Soul Collector | Tương thích qua adapter | Dùng công thức hiện có |

## Gameplay, hiệu năng và giới hạn hình ảnh

Developer Enemy Library có preset Common/Uncommon, Second Life theo ba state, Set đầy đủ/một phần/trộn, Set 9 khi đổi Bow → Dagger, 18 modifier và kiểm tra ngưỡng HP hoặc đòn chí tử. Inspector hiện số mảnh, threshold, cooldown, hiệu ứng và lịch sử ngắn. Dùng lại lớp đồ họa Resonance của Player cho vòng, tinh thể và dấu hiệu trigger với neo Enemy. Shadow Requiem có chỉ báo riêng trên Enemy. Bóng lặp của rig Player và pose quỳ riêng cho từng Enemy vẫn chưa được chuyển sang renderer modular.

Trong Chrome, các fixture đã chạy cả năm Resonance. Lượt đòn chí tử qua Developer Enemy Library cho thấy Second Life ACTIVE và AWAKENED giữ 1 HP, còn SEALED kết thúc ở 0 HP và không đặt cooldown hồi sinh. Đổi Bow → Dagger làm Set 9 mất ngưỡng tại commit. Các nhóm stress có nhiều Class, Tier, Trait và cả 18 modifier theo tổ hợp. Những lượt 5, 10 và 20 Enemy có Living Fortress, Shadow Requiem và Elemental Sanctuary hoạt động đồng thời.

| Enemy | Trung vị (ms) | P95 (ms) | Mẫu lỗi frame hoặc tài nguyên | Enemy còn lại sau clear |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 7.0 | 13.9 | 0 | 0 |
| 5 | 6.9 | 7.6 | 0 | 0 |
| 10 | 6.9 | 9.2 | 0 | 0 |
| 20 | 6.9 | 7.2 | 0 | 0 |

Mỗi lượt lấy mẫu 5 giây ở 1920×1080. Lượt 20 Enemy của Phase 3.2 có p95 11,2 ms. Bài Phase 3.3 có các fixture hiệu ứng khác, nên chênh lệch giữa hai lượt không dùng để kết luận về cải thiện hiệu năng.

**340/340 test đạt**, TypeScript và production build đạt. Chrome mở scene production với cả hai cờ lab mà không thấy hai Developer Lab. Developer Item Library qua phép thử các tab và giữ nguyên save Player đã seed. Gameplay Enemy cũng giữ nguyên save Player trong lượt Chrome.

## Tệp thay đổi

- `src/pixi/enemyPowers.ts`, `src/pixi/powers.ts`, `src/pixi/encounter.ts` và `src/pixi/rules.ts` kết nối effect host, resolver và ownership của đòn.
- `src/pixi/enemies.ts`, `src/pixi/enemyStats.ts` và `src/pixi/enemySkillCore.ts` xử lý stat, danh mục đang mặc, modifier, tài nguyên, quyết định AI và vòng đời.
- `src/pixi/resonanceView.ts` và `src/pixi/enemyView.ts` dùng chung lớp đồ họa Resonance. `src/components/EnemyEffectLab.tsx` và `src/components/EnemyLibrary.tsx` chứa công cụ dev.
- `tests/enemyEquipmentEffects.test.mjs` đối chiếu registry, state, 15 Set, 5 Resonance, sở hữu cooldown, hồi sinh, chuyển bộ và tự sửa. `tests/enemyEquipment.test.mjs` dùng epsilon cho chênh lệch số thực của stat Armor.

Phase 3.3 chờ duyệt gameplay. Các phụ thuộc đã hoãn trong bảng cần hệ thống tương ứng. Phase 3.4 chưa bắt đầu.

