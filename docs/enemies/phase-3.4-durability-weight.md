# Phase 3.4 — Độ bền, phá hủy và tải trọng trang bị Enemy

Phase 3.4 dùng bảng độ bền, CT06 và hệ số tải đã duyệt. Player combat, bảng độ hiếm, Class và timing Skill giữ nguyên. Phase 3.5 và Phase 4 chưa bắt đầu.

## Quy tắc hao và sửa

| Sự kiện đã xác nhận | Hao trên Enemy |
| --- | --- |
| Cận chiến gây sát thương | Một lần ở lần trúng đầu tiên của mỗi đòn hoặc Skill cận chiến. |
| Vũ khí bắn hoặc phép phóng đạn | Một lần khi phóng. Volley dùng chung một lượt hao, kể cả khi toàn bộ đạn trượt. Impact không hao thêm. |
| Khiên Shield hoặc Big Shield chặn thường và tiêu Stamina | Một lượt trên mỗi đòn hợp lệ. Perfect Block giữ quy tắc Player và không hao. |
| Đòn trực tiếp làm mất HP | Một lượt trên món giáp đủ điều kiện đầu tiên theo thứ tự slot của Inventory. |
| Đòn cận chiến trượt, né, echo, phản đòn phụ, DOT, recovery | Không hao. |
| Spellbook, Orb, bao đạn, phụ kiện, Skill phép tức thời không phóng đạn, Shield Bash | Chưa có sự kiện hao riêng tương ứng, nên giữ đồ nguyên. |

Tái sử dụng `applyWear`, `consume` và hệ số của ItemInstance. Sáu Rank vẫn dùng dải khởi tạo 20–65%, 30–75%, 40–80%, 50–85%, 60–90%, 70–95%. Common, Uncommon và Rare hao chuẩn. Legendary có trần ×5, hao ×0,5 trước CT06. CT06 hoạt động thêm ×0,8 trên món hợp lệ, nên ví dụ Legendary hao 0,4. SEALED không giảm hao. Rune không hao, không bị phá hủy và nằm ngoài bảng sinh.

Set đang mặc tích 1 điểm mỗi 30 giây. Timer giữ theo cùng ItemInstance và tách tại mốc commit khi một update đi qua thời điểm chuyển vũ khí. Bộ dự phòng giữ phần lẻ nhưng không tích thời gian khi đang cất. Trong Encounter, xử lý các đòn và projectile trước khi kết sổ sửa. Món chạm 0 bị gỡ ngay và không thể dùng lượt sửa đã xếp trong cùng update.

## Phá hủy và phản ứng AI

Khi về 0, runtime gỡ ID khỏi mọi view liên quan của bộ chính, bộ dự phòng và inventory đang mặc. Chỉ giữ metadata hủy gồm ID, định nghĩa và thời điểm. Renderer dùng danh sách item còn lại. Stat, Trait, ngưỡng Set, Resonance, tải và giới hạn tài nguyên được dựng lại. Tài nguyên chỉ bị chặn theo trần mới. Không có loot.

Đạn đã phóng giữ snapshot và tiếp tục bay theo quy tắc sở hữu hiện có. Mất đồ chặn các hit hoặc Skill tiếp theo cần món đã mất. Mất khiên gỡ Block và các Skill có điều kiện khiên. Mất vũ khí chính dừng action phụ thuộc vào vũ khí đó. AI đủ Tier có thể lấy bộ dự phòng hợp lệ qua bộ chuyển 500 ms với commit 250 ms, giữ nguyên cooldown. Brawler dùng clip Fist. Class không có fallback tay không hợp lệ rời cự ly giao tranh hoặc phòng thủ với lựa chọn còn lại, không được cấp món mới.

## Tải trọng

Cân một lần các món giáp và phụ kiện dùng chung, cộng cả hai bộ tay. Dung lượng là 20 + 2 × STR hiệu lực. Lightweight giảm trọng lượng vật lý của chính item, kể cả lúc cất. Các bonus chiến đấu khác của reserve vẫn tắt. Đổi tay không bớt số món mang theo. Nếu Strength hiệu lực thay đổi, dung lượng và tỉ lệ tải được tính lại.

Áp công thức đã duyệt theo các mốc 100%, 120%, 150% và 200%. Trên 150% bỏ Dodge. Trên 200% bỏ Dodge và Run. Giãn cách, phản ứng và điều kiện Class giữ nguyên. Không thêm thông số cân bằng chưa được duyệt.

Khi sinh xong gồm cả reserve, chỉ thử nhận biết nếu đang quá tải. Xác suất theo Tier là 0/30/60/85/100%. Bộ hiệu chỉnh thử tay phụ nhẹ hơn trước, sau đó xét main-hand hợp lệ theo Class, tối đa ba ứng viên. Cùng độ hiếm, giữ Level, Material, Grade, affix hợp lệ và độ bền. Legendary và Set giữ nguyên. Nhánh thay chỉ chấp nhận khi tỉ lệ tải giảm. Không chạy lại nhánh này trong giao tranh.

## Mô phỏng 600.000 bộ

Chạy `node tools/simulate-enemy-weight.mjs 100000`, 100.000 mỗi Rank, lấy mẫu đều cấp 1–40 và hai loài. JSON đầy đủ gồm số liệu theo từng cấp và phân bố số lượt thử. [Dữ liệu mô phỏng](phase-3.4-weight-simulation.json)

| Nhóm | Loadout | Quá tải trước | Nhận biết | Quá tải sau | Lượt thử |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 120,000 | 0 | 0 | 0 | 0 |
| 2 | 120,000 | 0 | 0 | 0 | 0 |
| 3 | 120,000 | 30 | 17 | 15 | 22 |
| 4 | 120,000 | 74 | 63 | 14 | 78 |
| 5 | 120,000 | 121 | 121 | 8 | 155 |

| Nhóm | Loadout | Quá tải trước | Nhận biết | Quá tải sau | Lượt thử |
| --- | ---: | ---: | ---: | ---: | ---: |
| Orc | 300,000 | 0 | 0 | 0 | 0 |
| Goblin | 300,000 | 225 | 201 | 37 | 255 |

| Nhóm | Loadout | Quá tải trước | Nhận biết | Quá tải sau | Lượt thử |
| --- | ---: | ---: | ---: | ---: | ---: |
| Normal | 100,000 | 9 | 8 | 1 | 9 |
| Veteran | 100,000 | 10 | 8 | 2 | 10 |
| Elite | 100,000 | 26 | 25 | 1 | 33 |
| Champion | 100,000 | 51 | 44 | 7 | 61 |
| Mini Boss | 100,000 | 73 | 66 | 13 | 80 |
| Boss | 100,000 | 56 | 50 | 13 | 62 |

| Nhóm | Loadout | Quá tải trước | Nhận biết | Quá tải sau | Lượt thử |
| --- | ---: | ---: | ---: | ---: | ---: |
| Shaman | 50,146 | 0 | 0 | 0 | 0 |
| Warrior | 49,889 | 0 | 0 | 0 | 0 |
| Spearman | 50,166 | 3 | 3 | 0 | 3 |
| Assassin | 50,118 | 0 | 0 | 0 | 0 |
| Rogue | 49,821 | 0 | 0 | 0 | 0 |
| Berserker | 50,283 | 0 | 0 | 0 | 0 |
| Marksman | 49,870 | 0 | 0 | 0 | 0 |
| Archer | 49,827 | 0 | 0 | 0 | 0 |
| Mage | 50,112 | 0 | 0 | 0 | 0 |
| Defender | 49,816 | 222 | 198 | 37 | 252 |
| Knight | 49,925 | 0 | 0 | 0 | 0 |
| Brawler | 50,027 | 0 | 0 | 0 | 0 |

Tổng **216.192** bộ có reserve. Quá tải **225 → 37**. Có **201** lượt nhận biết, **194** loadout được đổi và **255** lượt thử. Có 134 bộ dùng một lượt, 59 bộ dùng hai và 1 bộ dùng ba. Tier 1 và Tier 2 không có ca quá tải tự nhiên trong mẫu này, vì vậy không lấy mẫu này để ước lượng xác suất nhận biết của hai Tier đó. Fixture tải hợp lệ với reserve cho kết quả Tier 1 giữ 110%, Tier 5 từ 110% xuống 97,5% nhờ Big Shield → Shield trong một lượt.

## Developer Enemy Library, PixiJS và hồi quy

Inspector có điều chỉnh bền, thử sự kiện, phá món, timer Set, CT06, lịch sử, tình trạng cả hai bộ tay và telemetry tải. Các preset phục vụ test trực tiếp trong scene hiện có.

Chrome chạy PixiJS ở 1920×1080. Fixture cho thấy khiên bị gỡ sau khi chặn hao, Legendary có Reinforced giảm từ 10 xuống 9,6, và Enemy mất main-hand chuyển sang đúng ID vũ khí dự phòng đã có. Ở lượt dài, mảnh Set giữ nguyên ID và tự sửa từ 2 lên 3. Save Player được giữ nguyên.

| Enemy | Thời lượng đo (s) | Lượt hao trong combat | Món hủy | Frame lỗi | Trung vị (ms) | P95 (ms) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 5.0 | 5 | 1 | 0 | 7.0 | 7.2 |
| 5 | 5.0 | 17 | 2 | 0 | 6.9 | 7.1 |
| 10 | 5.0 | 37 | 4 | 0 | 6.9 | 7.1 |
| 20 | 36.5 | 71 | 6 | 0 | 6.9 | 7.1 |

Mọi lượt clear trả Enemy và projectile có nguồn Enemy về 0. Frame time đo ngắn trên Chrome headless. Lượt 20 Enemy của Phase 3.3 có p95 7,2 ms với fixture hiệu ứng khác.

**350/350 test đạt**. TypeScript và production build đạt. Bản production không tải hai Developer Lab. Developer Item Library qua phép thử năm tab và giữ nguyên save Player.

## Tệp thay đổi

- `src/pixi/enemies.ts`, `src/pixi/encounter.ts`, `src/pixi/enemyAI.ts` và `src/pixi/enemyView.ts` tích hợp hao, hủy, hồi sửa, tải và đường dự phòng hình ảnh.
- `src/pixi/enemyEquipment.ts` chứa cân tải và sửa loadout lúc sinh. `src/pixi/inventory.ts` dùng chung hàm sửa từng instance với Player. `src/pixi/enemyPowers.ts` đưa CT06 ra khỏi danh sách hoãn.
- `src/components/EnemyDurabilityLab.tsx` và `src/components/EnemyLibrary.tsx` cung cấp công cụ thử. `tests/enemyDurability.test.mjs` bảo vệ wear, phá hủy, fallback, tải và thứ tự sửa.
- `tools/simulate-enemy-weight.mjs` tái hiện mẫu. Báo cáo Phase 3.3 đã cập nhật dòng CT06.

Phase 3.4 sẵn sàng để duyệt gameplay. Phase 3.5 chờ duyệt.

