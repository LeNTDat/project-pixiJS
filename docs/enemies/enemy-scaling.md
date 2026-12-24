# Tính chỉ số chiến đấu của địch V1

Chỉ là đặc tả. Mặc định V1 có thể cấu hình. Không thay luật của người chơi.

## Trình tự duy nhất

1. Lấy [gốc loài](enemy-attributes.md).
2. Tính ngân sách theo cấp địa điểm.
3. Phân bổ theo lớp để có bộ tự nhiên A.
4. Tính các chỉ số tự nhiên từ A, giữ độ chính xác.
5. Nhân đúng một lần từng cột [hạng](enemy-rank.md) vào HP, MP, Stamina, sát thương và Armor tự nhiên tương ứng. Không nhân thuộc tính, tốc độ, hồi phục hay hao Stamina do đòn.
6. Áp phần tăng từ thuộc tính đồ, bonus trực tiếp và hiệu ứng đồ hợp lệ theo thứ tự hiện hành.
7. Áp modifier địch đang hiệu lực.
8. Áp buff và debuff tạm thời.
9. Chặn theo từng chỉ số. Làm tròn HP, MP và Stamina tối đa tới số nguyên gần nhất, nửa lên. Giữ độ chính xác cho hệ số, hồi phục, Armor và bonus sát thương tới bước xử lý đòn hiện có.
10. Xuất bộ chỉ số cuối. Khi thay nguồn, tính lại từ gốc, không cộng dồn vào kết quả cũ.

## Công thức tự nhiên

Đối chiếu src/pixi/rules.ts (coefficients, derive). Mười công thức tham chiếu khớp khi chưa mang đồ. CON, STR, AGI, DEX, INT lần lượt viết C, S, Aɡ, D, I.

Chỉ số | Giá trị trước đồ
---|---
HP tối đa và hồi mỗi giây | 50 + 5C và 0,2 + 0,05C
Armor (Physical Defense) | 2C
Cộng cận chiến và sức mang | 1,5S và 20 + 2S
Độ chính xác tầm xa và cộng sát thương tầm xa | min(100, 75 + D)% và 1,2D
Cộng phép | 1,5I
Mana tối đa và hồi mỗi giây | 20 + 3I và 0,5 + 0,15I
Hệ số di chuyển | clamp(1 + 0,02 × (Aɡ − 10), 0,5, 1,5)
Cửa sổ né | clamp(200 + 4Aɡ, 120, 320) ms
Tỉ lệ và sát thương chí mạng | 5 + 0,4D + 0,1Aɡ (%) và 150%, trần cuối 65% và 300%

Các trần trong bảng mô tả kết quả khi không có đồ. Có bonus thì cộng trước khi chặn. Giữ điều kiện hồi và hiệu ứng bộ tương thích. [Stamina](enemy-stamina.md) dùng riêng phần tăng tự nhiên CON và AGI. [Kháng nguyên tố](enemy-resistance.md) thay phòng thủ phép.

## Tách đóng góp trang bị

Với hàm dẫn xuất chưa chặn f, hệ số hạng R (1 nếu không có) và bộ thuộc tính hiệu lực B sau effectiveAttributes, dùng R × f(A) + [f(B) − f(A)] trước bonus trực tiếp. Không gọi lại toàn bộ derive trên kết quả đã nhân. Ví dụ Goblin cấp 1 Elite mang +2 CON và +10 HP có 2 × 80 + 10 + 10 = 180 HP, Armor = 1,25 × 12 + 4 = 19. Stamina vẫn 120. Bonus phần trăm bộ áp đúng một lần lên tổng theo luật bộ.

Khi vũ khí chọn nhánh weighted của src/pixi/arsenal.ts, dùng hàm trọng số STR/DEX/AGI/INT của vũ khí thay hàm cộng sát thương tương ứng cho cả A và B. Không cộng cả hai công thức. Gọi A là thuộc tính tự nhiên và B là bộ sau đồ. Sát thương tự nhiên = sát thương cơ bản của hành động + f(A). Sát thương cuối trước hiệu ứng = tự nhiên × R + sát thương vũ khí + [f(B) − f(A)] + sát thương bổ sung từ đồ. Giá trị base của vũ khí sau Grade thuộc phần vũ khí, không dùng lại làm gốc hành động. Sau đó áp modifier, buff, chí mạng và phòng thủ mục tiêu. Cùng nguyên tắc cho HP, Mana, Armor và Stamina theo ngoại lệ tăng trưởng tự nhiên đã nêu. Không ghi kết quả lên vật phẩm.

## Điểm khác với dữ liệu trước đây

- Armor Elite đổi từ 1,20 thành 1,25 theo bảng mới được chỉ định rõ. EM09 hoạt động theo [bảng hạng](enemy-rank.md), áp một lần sau trang bị. EM18 dùng tên Electric cùng nghĩa với Lightning cũ.
- Kháng và tương khắc khác mã hiện hành như ghi trong tài liệu kháng. Không ghép hai cách tính.
- src/pixi/balance.ts dùng stDelay 750 ms, chạy 8/s, nỏ 10 và hồi theo đứng/đi cho người chơi. Địch theo bảng riêng, không sao chép các mặc định đó.

## Mốc tính toán

HP tối đa / Stamina tối đa ở Normal, không đồ hoặc hiệu ứng. Các cấp ngoài vùng sinh chỉ để so sánh. Dragon chỉ để đối chiếu.

Hồ sơ | 1 | 10 | 20 | 25 | 30 | 40
---|---:|---:|---:|---:|---:|---:
Slime Green | 70/50 | 100/61 | 135/73 | 155/79 | 170/85 | 205/97
Slime Red | 70/50 | 85/56 | 100/62 | 105/64 | 115/68 | 130/74
Slime Orange | 70/50 | 115/64 | 165/80 | 190/88 | 215/95 | 265/111
Slime Pink | 70/50 | 110/63 | 155/78 | 180/86 | 200/92 | 245/107
Slime Black | 70/50 | 95/59 | 125/70 | 140/75 | 155/80 | 185/91
Goblin Warrior | 80/100 | 135/119 | 195/140 | 225/151 | 255/161 | 315/182
Goblin Archer | 80/100 | 105/112 | 135/126 | 150/133 | 165/140 | 195/154
Goblin Mage | 80/100 | 100/109 | 120/118 | 130/122 | 140/127 | 160/136
Orc Defender | 125/150 | 205/176 | 295/205 | 340/220 | 385/234 | 475/263
Orc Berserker | 125/150 | 170/167 | 220/186 | 245/196 | 270/205 | 320/224
Orc Shaman | 125/150 | 160/163 | 200/177 | 220/184 | 240/191 | 280/205
Fire Dragon | 175/300 | 245/324 | 320/350 | 355/362 | 395/375 | 470/401

Đã tính 40 cặp loài–lớp × 40 cấp × 6 hạng. Kiểm tra tổng điểm, tính lặp lại, tăng không giảm và 24 mốc Stamina cấp 1. Đây là kiểm tra toán học, chưa đo kết quả giao chiến.
