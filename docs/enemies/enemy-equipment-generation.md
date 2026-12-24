# Sinh trang bị địch V1

Các bảng xác suất là mặc định đã duyệt, có thể cấu hình. Thứ tự phá hòa, chọn đều khi thiếu trọng số, chính sách thử thay và hạt mô phỏng là giả định kỹ thuật để kiểm chứng. Không thay danh mục gốc.

## Trình tự

1. Xác định loài, lớp, hạng, cấp và AI Tier theo [quần thể](enemy-spawn.md).
2. Kiểm tra [quyền dùng đồ](enemy-equipment.md).
3. Chọn hồ sơ vũ khí và bộ hợp lệ.
4. Giữ chỗ cho yêu cầu bắt buộc của lớp.
5. Thử độc lập từng ô tùy chọn còn hợp lệ.
6. Chọn độ hiếm trong tập khả thi.
7. Lọc ứng viên theo ô, lớp, cấp, tay, loại đạn và định nghĩa.
8. Xác định vật liệu, Grade và cấp yêu cầu nếu áp dụng.
9. Kiểm tra chấp nhận mảnh Set, xử lý phương án thường nếu bị từ chối.
10. Sinh affix và Trait bằng hàm hiện có.
11. Sinh [độ bền](enemy-equipment-durability.md).
12. Tính cân nặng và sức mang dự kiến, gồm hiệu ứng hợp lệ.
13. Xét nhận biết quá tải.
14. Chốt từng instance, ID và ô.
15. Tính bonus trang bị từ đầu.
16. Xét ngưỡng Set và Hidden Resonance.
17. Tính [chỉ số địch](enemy-scaling.md) từ nguồn đã chốt, không cộng lại bản dự tính.
18. Ghi sở hữu và [điều kiện xét rơi](enemy-equipment-loot.md).

Để tái lập, lưu phiên bản danh mục và cấu hình, seed, ID trận và thứ tự địch. Duyệt ô theo bảng, giữ thứ tự khóa danh mục cố định, truyền cùng bộ sinh số vào mọi phép chọn kể cả createInstance. Ghi lại số lần rút và nhánh thay thế. Không thử vô hạn. Lọc trước, chia mỗi trọng số cho tổng còn lại. Bỏ ô tùy chọn nếu tổng bằng 0, báo lỗi nếu bắt buộc. Không nâng xác suất bằng cách thử lại.

## Ô trang bị

| Slot | Normal | Veteran | Elite | Champion | Mini Boss | Boss |
|---|---:|---:|---:|---:|---:|---:|
| Main Hand | 100% | 100% | 100% | 100% | 100% | 100% |
| Off-hand | 30% | 50% | 70% | 85% | 100% | 100% |
| Head | 20% | 40% | 65% | 85% | 100% | 100% |
| Chest | 40% | 65% | 85% | 100% | 100% | 100% |
| Legs | 30% | 50% | 75% | 90% | 100% | 100% |
| Hands | 15% | 35% | 60% | 80% | 100% | 100% |
| Feet | 25% | 45% | 70% | 90% | 100% | 100% |
| Ring 1 | 5% | 15% | 35% | 60% | 85% | 100% |
| Ring 2 | 2% | 10% | 25% | 50% | 75% | 100% |
| Necklace | 5% | 15% | 35% | 60% | 85% | 100% |
| Seal | 0% | 5% | 15% | 35% | 65% | 100% |

Kỳ vọng lý thuyết bằng tổng xác suất trên 11 ô trước ràng buộc, xem cột E bên dưới. Trừ xác suất của ô khóa hoặc cộng phần thiếu tới 1 của ô bắt buộc. Không ép số món vào khoảng hạng cũ.

## Vật liệu và Grade

Nguồn chuẩn là materials và createInstance trong src/pixi/equipmentData.ts. Đã đối chiếu đủ sáu dòng Grade và khoảng cấp, không có sai khác. Không sửa định nghĩa. Chọn vật liệu theo cấp địch:

| Enemy Level | Iron | Steel | Platinum | Mithril | Orichalcum | Adamantite |
|---|---:|---:|---:|---:|---:|---:|
| 1–7 | 100% | 0 | 0 | 0 | 0 | 0 |
| 8–15 | 65% | 35% | 0 | 0 | 0 | 0 |
| 16–23 | 15% | 55% | 30% | 0 | 0 | 0 |
| 24–29 | 0 | 20% | 55% | 25% | 0 | 0 |
| 30–35 | 0 | 5% | 25% | 50% | 20% | 0 |
| 36–39 | 0 | 0 | 15% | 35% | 50% | 0 |
| 40 | 0 | 0 | 5% | 25% | 60% | 10% |

Chỉ giữ ứng viên có cấp yêu cầu ≤ cấp địch, kể cả đồ cấp thấp. Trọng số 0 không tự mở khi lọc. Nếu không cố định, chọn đều trong Grade hợp lệ và cấp nguyên từ min vật liệu tới min(max vật liệu, cấp địch). Với đồ cố định tôn trọng cấp định nghĩa. Set giữ vật liệu, Grade và cấp của chính nó, không áp bảng vật liệu thường.

## Độ hiếm theo ô đã mở

| Rank | Common | Uncommon | Rare | Legendary | Set |
|---|---:|---:|---:|---:|---:|
| Normal | 84% | 15% | 1% | 0% | 0% |
| Veteran | 60% | 32% | 8% | 0% | 0% |
| Elite | 25% | 50% | 24% | 0.8% | 0.2% |
| Champion | 10% | 35% | 51% | 3% | 1% |
| Mini Boss | 0% | 20% | 65% | 10% | 5% |
| Boss | 0% | 5% | 60% | 20% | 15% |

| Rank | Maximum Legendary Items |
|---|---:|
| Normal | 0 |
| Veteran | 0 |
| Elite | 1 |
| Champion | 2 |
| Mini Boss | 3 |
| Boss | 5 |

Loại Runes. Kiểm tra trước sự tồn tại của ứng viên từng độ hiếm. Khi đạt trần Legendary ngẫu nhiên của cá thể thì bỏ nhánh này và chuẩn hóa lại. Không giới hạn số món Set. Chỉ dùng khả năng có sẵn của src/pixi/legend.ts và [danh mục Trait](../traits.md). Legendary có 70% không thử Trait thứ sáu, 30% thử. Khi thử, Common/Uncommon/Legendary tương ứng 65/30/5%. Hai nhóm đầu ACTIVE, nhóm Legendary 70% ACTIVE và 30% SEALED. Nhóm không có Trait hợp lệ thì bỏ qua theo drawTrait. Giữ tiến độ từng ID. Chỉ trận chỉ định thủ công mới có thể bắt đầu AWAKENED.

## Chấp nhận mảnh Set

Chọn đều trong các mảnh hợp lệ ở ô đã chọn, không ưu tiên bộ đang có. Cho phép trộn bộ ở mọi hạng. Loại trùng định nghĩa đã dùng. Đếm mảnh riêng biệt của đúng bộ trong bộ đang mặc, cộng một cho ứng viên.

| Candidate piece number | Acceptance multiplier |
|---|---:|
| 1 | 1.0 |
| 2 | 0.75 |
| 3 | 0.40 |
| 4 | 0.10 |
| 5 | 0.01 |
| 6–10 | 0.005 |
| 11 | 0.001 |

| Total Set size | Completion multiplier |
|---|---:|
| 2 | 0.20 |
| 3 | 0.15 |
| 4 | 0.10 |
| 5 | 0.05 |
| 6–11 | 0.01 |

Thử một lần sau khi đã có ứng viên. Xác suất bằng hệ số thứ tự nhân hệ số hoàn tất nếu đủ toàn bộ bộ, ngược lại nhân 1. Nếu trượt, chọn lại đúng một lần từ độ hiếm thường ngoài Set còn hợp lệ, kể cả giới hạn Legendary, rồi dùng quy tắc vật liệu thường. Không thử Set lần nữa. Dùng [ngưỡng gốc](../sets.md) và đếm mỗi định nghĩa một lần. Đủ bộ tự nhiên thì cho phép Hidden Resonance tương thích ở mọi hạng. Không bảo đảm bộ cho thủ lĩnh.

## Quá tải

| AI Tier | Weight awareness probability |
|---|---:|
| Tier 1 — Instinct | 0% |
| Tier 2 — Basic | 30% |
| Tier 3 — Tactical | 60% |
| Tier 4 — Advanced | 85% |
| Tier 5 — Adaptive | 100% |

Dùng weights trong src/pixi/inventory.ts. Cộng cả đồ mang theo, áp CT05 hợp lệ trên đúng món. Sức mang = 20 + 2 × STR hiệu lực, gồm bonus đồ và bộ. Chỉ khi tổng vượt sức mang mới thử nhận biết một lần theo AI Tier, không dùng INT. Nếu thành công, thử tối đa ba lần thay món nhẹ hơn, dừng khi đủ nhẹ hoặc hết ứng viên. Mỗi lần phải tính lại cả tải, thuộc tính, Trait, bộ, giới hạn tài nguyên và hành động hợp lệ. Không mất yêu cầu lớp, không thử lại độ hiếm, Trait hoặc xác suất Set. Đề xuất chỉ thay món thường bằng ứng viên cùng độ hiếm hợp lệ, giữ nguyên Legendary và Set, từ chối thay nếu tỉ lệ tải không giảm.

Defender và Knight có thể giữ giáp khi quá tải nhẹ. Rogue, Assassin và Archer ưu tiên cơ động. Berserker giữ vũ khí chính. Mage và Shaman ưu tiên công dụng phép. Lớp khác cân bằng. Sau ba lần giữ kết quả, kể cả còn quá tải. Áp bảng riêng cho địch bên dưới.

## Dự phòng và quá tải V1

| AI Tier | Reserve weapon probability |
|---|---:|
| Tier 1 — Instinct | 0% |
| Tier 2 — Basic | 0% |
| Tier 3 — Tactical | 30% |
| Tier 4 — Advanced | 60% |
| Tier 5 — Adaptive | 90% |

Chỉ thử một lần cho Goblin hoặc Orc có phương án thứ hai hợp lệ theo [lớp và đổi vũ khí](enemy-class.md#enemy-weapon-switching), tối đa một bộ. Sinh trước bước cân tải. Không tính tay không là món đồ. Xác suất áp dụng sau khi loại bộ trùng hoặc không tương thích. Mỗi món dự phòng có ID riêng, dùng cùng quy tắc cấp, độ hiếm, độ bền và trần Legendary toàn cá thể. Khi xét mảnh Set dự phòng, chỉ xét các món sẽ mặc cùng nhau. Không tạo món mới trong trận.

Tỉ lệ tải = tổng trọng lượng đồ mang theo / sức mang hiện tại. Đếm theo ID duy nhất, kể cả dự phòng nhưng không kích hoạt Trait dự phòng. Tính lại sau thay, đổi bộ và hủy. Sau các lần thử giảm tải, chọn đúng một dòng cho địch, áp một lần lên giá trị chưa phạt. Không đổi trọng lượng món hay hệ số người chơi.

| Weight ratio | Movement | Stamina Regen | Dodge Cost |
|---|---:|---:|---:|
| ≤100% | Normal | Normal | Normal |
| >100%–120% | -10% | -10% | +15% |
| >120%–150% | -25% | -25% | +30% |
| >150%–200% | -40% | -40% | Dodge disabled |
| >200% | -60% | -50% | Dodge and Run disabled |

Mỗi khoảng sau loại đầu trái và gồm đầu phải, dùng tỉ lệ thực chưa làm tròn. Ví dụ đúng 150% vẫn cho né, đúng 200% vẫn cho chạy. Khi cấm, bỏ hành động khỏi lựa chọn AI.

## Kiểm tra mới với dự phòng

Dùng [mẫu 1,2 triệu Goblin và Orc](enemy-loot.md) với trọng số Set hiện hành. Số đủ điều kiện dưới đây loại Brawler dùng tay không và bộ trùng. Nhận biết chỉ thử khi quá tải. Mô phỏng thử giảm cân cho tay phụ rồi tay chính bằng món thường cùng độ hiếm, tính lại STR, trọng lượng và bonus bộ, giữ món mới nếu tỉ lệ giảm. Tối đa ba lần. Không cấp dự phòng khác khi thất bại.

Tier | Đủ điều kiện | Có dự phòng | Quá tải trước | Nhận biết | Còn quá tải
---|---:|---:|---:|---:|---:
1 | 204088 | 0 | 0 | 0 | 0
2 | 204392 | 0 | 0 | 0 | 0
3 | 203864 | 61033 | 454 | 287 | 199
4 | 204334 | 122388 | 875 | 721 | 222
5 | 204665 | 184135 | 1300 | 1300 | 124

Goblin có thể quá tải tự nhiên. Ví dụ Defender cấp 1 mang Hammer và Big Shield, đủ giáp/phụ kiện, thêm Sword và Shield dự phòng đạt 35,2 trên sức mang 32 khi không có bonus. Orc chưa quá tải trong mẫu. Không tăng cân nặng để tạo kết quả.

## So sánh Set, chỉ mô phỏng

Giữ nguyên hệ số hoàn tất. Phương án thử thay hệ số nhận mảnh thứ 2, 3, 4, 5, 6–10 và 11 lần lượt bằng 1 / 0,8 / 0,4 / 0,1 / 0,05 / 0,01. Mảnh đầu giữ nguyên. Không áp vào cấu hình chính. Dùng chung ô, lớp, cấp, trạng thái bộ sinh số trước khi chọn món cho mỗi cặp. Đếm mảnh khác nhau đang mặc của cùng một bộ, không tính dự phòng. Mỗi ô là số quan sát hiện hành → thử nghiệm trên 200.000 cá thể/hạng. Cột cuối đếm số bộ hoàn chỉnh.

Hạng | ≥2 | ≥3 | ≥4 | ≥5 | Đủ bộ
---|---:|---:|---:|---:|---:
Normal | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0
Veteran | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0
Elite | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0
Champion | 18 → 25 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0
Mini Boss | 876 → 1149 | 4 → 11 | 0 → 0 | 0 → 0 | 10 → 11
Boss | 8428 → 11044 | 203 → 493 | 1 → 11 | 0 → 0 | 95 → 122

Với đúng chuỗi ứng viên, qua toàn bộ kiểm tra bộ 5 món tăng từ 0,0015% lên 0,16%. Bộ 11 món tăng từ 9,375×10⁻²¹ lên 10⁻¹² dạng xác suất (0,032 × 0,05⁵ × 0,01 × 0,01). Chưa tính cơ hội chọn đúng món. Không thấy ≥5 mảnh không có nghĩa là bất khả thi. Khuyến nghị thử phương án mới nếu muốn tăng cơ hội đạt ngưỡng 2–3 mà vẫn hiếm ở 4 trở lên. Chờ duyệt riêng.

## Đối chiếu lịch sử trước khi thêm dự phòng

Giữ kết quả mô phỏng cũ để đối chiếu, không dùng như tham số sinh. Mẫu 100.000 bộ mỗi hạng, seed 20261224, chỉ bộ đang mặc. E là tổng xác suất mở 11 ô trước ràng buộc. Ba cột kế là số món trung bình. Bền là % độ bền ban đầu trung bình, rơi là kỳ vọng món đang mặc còn nguyên. Các cột mảnh là số trường hợp theo nhóm lớn nhất cùng bộ, không có mẫu từ bốn mảnh trở lên.

Hạng | E | Mặc | Legendary | Set | Bền | Rơi | 2 mảnh | 3 mảnh | Đủ bộ 2
---|---:|---:|---:|---:|---:|---:|---:|---:|---:
Normal | 2.72 | 2.6734 | 0 | 0 | 42.444 | 0.62771 | 0 | 0 | 0
Veteran | 4.3 | 4.16523 | 0 | 0 | 52.486 | 0.86483 | 0 | 0 | 0
Elite | 6.35 | 6.12212 | 0.04769 | 0.00624 | 59.983 | 0.99246 | 0 | 0 | 0
Champion | 8.35 | 8.06679 | 0.24085 | 0.04639 | 67.472 | 0.99089 | 11 | 0 | 0
Mini Boss | 10.1 | 9.74626 | 0.98041 | 0.27745 | 74.998 | 0.85548 | 414 | 2 | 5
Boss | 11 | 10.65274 | 2.28226 | 0.91468 | 82.482 | 0.68360 | 4172 | 84 | 50

Không có quá tải ở 12 lớp và 5 Tier trong mẫu cũ chỉ mặc một bộ. Cận 27,2 dưới sức mang tối thiểu 32. Kiểm tra giả lập riêng 42/32 giảm 2 mỗi lượt cho thấy giới hạn ba lượt dừng ở 36/32. Không dùng tải giả trong mẫu mới.

Kiểm tra trước đó gồm 418.241 tổ hợp Guard Overflow tại D=100, S nguyên 0–100, C nguyên 0–40 và G bước 1 điểm phần trăm. Không vượt D. Đã kiểm tra sáu hạng, 18 ID modifier và EM09 không cộng dồn. Mẫu Set 8 mất khiên còn một mảnh, món còn lại giữ ID và độ bền.
