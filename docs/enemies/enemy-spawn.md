# Quần thể địch V1

Mỗi [điểm](../world/world-point.md) có địch tham chiếu một mục spawns trong [JSON](../../src/assets/world/v1-preview/world-points.json). Không chia quần thể giữa các cảnh. Hai cột tổng và AI là khung ban đầu theo yêu cầu. Các cột còn lại và phân bổ chi tiết là mặc định đề xuất để thử nghiệm.

Vùng | Tổng | AI | Hoạt động tối đa | Cùng đánh | Nhóm tuần | Nhóm viện | Phát hiện / đuổi (px)
---|---|---|---|---|---|---|---
An toàn | 0 | — | 0 | 0 | 0 | 0 | 0 / 0
Outskirts | 2–4 | 1–2 | 2 | 1 | 1 | 0 | 100 / 180
Wilderness | 3–6 | 1–3 | 4 | 2 | 2 | 0 | 130 / 230
Danger | 5–8 | 2–4 | 5 | 2 | 2 | 1 | 150 / 260
Camp | 4–8 | 2–3 | 5 | 2 | 1 | 1 | 140 / 240
Village địch | 10–18 | 2–4 | 7 | 3 | 3 | 2 | 160 / 280
Stronghold | 12–20 | 3–5 | 8 | 3 | 3 | 3 | 180 / 300
Horde | 15–30 | 1–4 | 10 | 4 | 4 | 3 | 170 / 320

## Ngân sách và giới hạn

- Chọn tổng trong khoảng, trần cứng max bằng đầu trên. Tính cả thủ lĩnh, đơn vị nghỉ và dự bị. Ưu tiên vị trí bắt buộc trước, giảm nhóm nếu thiếu quân. Mỗi nhóm tuần hoặc viện tối đa hai đơn vị. Viện binh điều quân sẵn có, không sinh thêm.
- active giới hạn số đang phản ứng hoặc giao chiến. attackers giới hạn số cùng tấn công người chơi trên toàn điểm, kể cả tầm xa và thủ lĩnh. Các đơn vị còn lại giữ vị trí, chờ lượt. Trả lượt khi kết thúc hoặc hủy đòn.
- Cách tối thiểu 6 giây giữa các đợt sinh. Chỉ hồi sinh sau 90 giây kể từ Reset, hoãn nếu trận liên quan đang hoạt động. Không thay quân chết giữa trận. Chọn nền hợp lệ cách người chơi ít nhất 120 px logic, ngoài vùng an toàn. Không có chỗ thì hoãn.
- Biên cứng là vùng đi được của cảnh mang ID territory, trừ vùng an toàn và lối chuyển cảnh. Tuần tra quanh mốc trong 60 px ở đồn, 90 px ngoài tự nhiên. Đo phát hiện từ địch, truy đuổi từ mốc. Chạm giới hạn thì quay về.

## Chọn địch

1. Giữ riêng special đang bật tại Night Claw và Thorn Keep. Bog Teeth có suất tắt. Không chọn Mini Boss hoặc Boss bằng trọng số.
2. Dùng speciesWeights cho suất ngẫu nhiên. Với Goblin và Orc, lọc trọng số [lớp](enemy-class.md) theo danh sách tại điểm rồi chuẩn hóa. Dùng khoảng AI ưu tiên giao với khung vùng cho cấu hình đề xuất, không tự nâng AI theo hạng. Golden Fields chỉ cấp AI 1, hai đồng kế tiếp tối đa 2. Tôn trọng [quyền chiến thuật](enemy-ai.md).
3. Theo [hạng](enemy-rank.md), giữ Normal/Veteran/Elite/Champion ở 70/20/8/2. Golden Fields chỉ Normal. Silk Plains và Highcourt Plains dùng hai hạng đầu (77,78/22,22%). Từ Western Grassland đến Deep Forest dùng ba hạng đầu (71,43/20,41/8,16%). Từ Night Claw dùng đủ bốn. Không thay hệ số, modifier hay phần thưởng.
4. Cấp lấy theo điểm. Tách loài, lớp, hạng, cấp, AI, trang bị, modifier, phe và lãnh địa. Trang bị Goblin/Orc phải đủ cấp, đúng lớp, tay và ô tương thích, áp dụng quy tắc đổi vũ khí hiện có. Không cấp đồ hình người cho Slime.

## Slime

slimeWeights là phần trăm có điều kiện sau khi chọn Slime, mỗi điểm tổng 100, thiếu khóa tính là 0. Sun Meadow dùng SL01/02/03/04/07, Elderwood dùng SL01/03/04/05/07/09/10, Mist Vale dùng SL02/05/06/07/08/09/10. Bắt đầu với Green và Blue, mở dần hiệu ứng. Pink tối đa 5%. Giữ nguyên hệ sát thương, tích trạng thái, Healing Pulse và Life Absorption cùng EM04 theo [định nghĩa SL01–SL10](enemy-class.md).
