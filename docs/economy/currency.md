# Tiền tệ V1

Ví tương lai chỉ lưu một số nguyên Copper không âm, tách khỏi cả hai kho. 100 Copper = 1 Silver, 100 Silver = 1 Gold. Với tổng C, hiển thị floor(C/10000) Gold, floor(C/100) mod 100 Silver và C mod 100 Copper. Ví dụ 12345 thành 1 Gold 23 Silver 45 Copper. Từ chối giao dịch âm, thiếu số dư, tràn hoặc có phần lẻ. Nhặt tự động đúng một lần theo [bán kính hiện hành](../inventory/ground-loot.md), kể cả khi đầy kho.

Mọi địch hợp lệ đã chết rơi tiền 100%, kể cả Slime từng nuốt tiền. Không thưởng bia tập, thực thể debug hay mục tiêu kiểm thử không thưởng. Dùng cấp địch L. Rút đều số nguyên trong khoảng đóng [max(1,L×min), L×max]. Hai đầu đã tính hạng, không nhân thêm Gold × cũ trong enemy-rank.md, độ hiếm, đồ mặc hay trạng thái phá hủy. Chỉ là cấu hình, không mở trận Boss hoặc Dragon.

| Rank | Minimum Copper | Maximum Copper |
|---|---:|---:|
| Normal | Level × 1 | Level × 3 |
| Veteran | Level × 2 | Level × 5 |
| Elite | Level × 4 | Level × 8 |
| Champion | Level × 8 | Level × 15 |
| Mini Boss | Level × 20 | Level × 40 |
| Boss | Level × 50 | Level × 100 |

## Ví dụ khoảng Copper

Hạng | 1 | 10 | 20 | 25 | 30 | 40
---|---|---|---|---|---|---
Normal | 1–3 | 10–30 | 20–60 | 25–75 | 30–90 | 40–120
Veteran | 2–5 | 20–50 | 40–100 | 50–125 | 60–150 | 80–200
Elite | 4–8 | 40–80 | 80–160 | 100–200 | 120–240 | 160–320
Champion | 8–15 | 80–150 | 160–300 | 200–375 | 240–450 | 320–600
Mini Boss | 20–40 | 200–400 | 400–800 | 500–1000 | 600–1200 | 800–1600
Boss | 50–100 | 500–1000 | 1000–2000 | 1250–2500 | 1500–3000 | 2000–4000

Kỳ vọng bằng trung bình hai đầu. Tạo tiền trên đất trước, chỉ ghi ví khi nhặt. Không tự ghi có lần thứ hai nếu xử lý lại sự kiện.
