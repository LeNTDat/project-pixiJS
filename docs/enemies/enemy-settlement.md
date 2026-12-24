# Đồn trú và báo động V1

Áp dụng [ngân sách tại điểm](enemy-spawn.md), [quan hệ phe](enemy-faction.md) và [khả năng AI](enemy-ai.md). Bố trí và ngưỡng dưới đây là đề xuất.

- **Enemy Camp** — Goblin Camp, Orc Encampment và Mist Camp có gác cổng, tuần ngắn, quân nghỉ và tối đa một nhóm viện. Báo động đơn giản. Tại Mist Camp chỉ Goblin nhận nhiệm vụ gác, Slime sống cùng khu vực. Fox Hollow là bãi săn.
- **Night Claw** — lính Goblin gác lối vào, Archer giữ tháp nhìn ra đường tuần. Tuyến tuần nối kho tiếp tế với doanh trại. Shaman hỗ trợ trong sân. Nhà tù trưởng là lãnh địa riêng của Goblin Chieftain cấp 25.
- **Thorn Keep** — phòng tuyến cổng có Orc giáp nặng, xạ thủ tuyến sau. Doanh trại cấp quân viện. Bố trí một Defender Elite cố định bảo vệ khu chỉ huy của Orc Chieftain cấp 30, trừ suất này trước khi chọn hạng ngẫu nhiên.
- **Bog Teeth** — chia đàn Orc thành nhiều nhóm lang thang và chốt độc lập. Kích động theo cụm, tối đa ba nhóm viện. Champion theo trọng số. Suất Mini Boss mặc định tắt.

## Chuyển trạng thái

1. **Passive** — nghỉ, gác hoặc tuần. Dấu hiệu chưa rõ chuyển sang **Suspicious** để kiểm tra. Không xác nhận trong 3 giây thì về Passive.
2. **Alerted** — xác nhận mục tiêu hoặc nhận tin hợp lệ. Lính gác báo đồng minh trong 150 px cùng đồn một lần mỗi sự kiện, không truyền tiếp. Đơn vị tuần có thể xin trợ giúp. Chỉ chuyển **Combat** khi có mục tiêu hợp lệ trong biên và còn suất hoạt động.
3. **Combat** — giữ vị trí bắn có lợi, hỗ trợ ưu tiên đồng minh bị thương hợp lệ. **Reinforcement** khi có yêu cầu, còn dự bị và đủ 6 giây từ lần gọi trước. Trừ một nhóm rồi trở lại Combat. Hết dự bị thì bỏ qua. Không cấp chiến thuật phối hợp vượt AI Tier.
4. Mất dấu chuyển **Searching**, tìm quanh vị trí cuối tối đa 5 giây. Thấy lại thì Alerted. Hết giờ hoặc vượt biên chuyển **Returning**. Về mốc và hết đe dọa thì **Reset**, xóa lượt đánh và báo động. Chỉ làm mới dự bị khi bắt đầu quần thể mới.

Mini Boss chỉ nhập trận khi người chơi vào lãnh địa riêng và thủ lĩnh xác nhận địch hoặc nhận báo động tại đó. Không kéo thủ lĩnh ra khỏi khu vực bằng báo động từ cổng.
