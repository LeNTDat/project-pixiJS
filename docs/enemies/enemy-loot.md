# Phần thưởng khi địch chết V1

Phạm vi thiết kế, chưa chạy trong game. Năm nguồn bật tắt và cấu hình riêng, có thể cùng trúng. [Tiền](../economy/currency.md), [vật liệu](../economy/monster-materials.md), [trang bị cơ bản](enemy-loot-tables.md), [trang bị sở hữu](enemy-equipment-loot.md) và phần thưởng đặc biệt. Dự phòng là nhánh của đồ sở hữu. Special chưa trả thưởng. Không mở thêm điểm, trận Boss hay Dragon.

## Giao dịch tử vong

1. Xác nhận địch chết hợp lệ, loại bia tập, debug và mục tiêu không thưởng.
2. Khóa bằng ID lần vào Point + ID cá thể + lần sống. Chỉ nhận một sự kiện cho một lần chết, dù có nhiều nguồn sát thương.
3. Chốt kết quả đòn cuối và [hủy món vỡ](enemy-equipment-durability.md) trước khi xét thưởng. Không gây sát thương lần hai.
4. Chụp danh sách còn sống theo ID, tách đang mặc và dự phòng, không sửa đồ.
5. Rút tiền một lần.
6. Thử từng lượt vật liệu theo loài.
7. Thử đồ cơ bản mới hoặc chỉ xét [đồ Slime nuốt](slime-swallowed-equipment.md), không dùng đồng thời.
8. Xét mỗi món đang mặc còn hợp lệ bằng xác suất tổng.
9. Xét ID dự phòng chưa xử lý bằng xác suất cơ bản.
10. Giữ chỗ cho Special theo [số lượt](enemy-loot-tables.md), chưa phát vật mẫu.
11. Kiểm tra chủ và tập ID đã xét, kể cả lượt trượt. Đồ mới phải có ID chưa tồn tại. Không nhân bản khi chuyển quyền.
12. Tạo mục trên đất cho kết quả trúng, tách chồng quá giới hạn.
13. Gắn [hạn và bảo vệ theo nguồn](../inventory/ground-loot.md).
14. Đăng ký nhặt và ghi hoàn tất cùng kết quả. Nếu lỗi giữa chừng, phục hồi giao dịch hoặc dùng lại kết quả đã chốt, không quay lại thưởng. Lặp sau hoàn tất không tạo lại đồ đã nhặt.
15. Dọn địch, không dọn vật phẩm trên đất.

Đề xuất tái lập qua seed, phiên bản bảng, khóa lần chết, nguồn và thứ tự lượt hoặc ID đã sắp. Tách luồng số ngẫu nhiên giữa nguồn để thay đổi trang bị không ảnh hưởng tiền và vật liệu.

## Mẫu kiểm tra ngoại tuyến

1.800.000 lần chết giả lập, mỗi cặp loài–hạng 100.000. Cấp đều 1–40, các lớp hình người và AI Tier chọn đều để thử giới hạn, Slime chọn đều mười màu. Không phản ánh phân bố thực ở từng Point. Dùng [bảng trang bị](enemy-equipment-generation.md) chính, bộ dự phòng theo bảng đổi, Brawler không có món dự phòng. Chọn đều vũ khí chính hợp lệ, mở ô tay phụ theo xác suất trừ Defender. Dùng danh mục thực, trọng lượng gốc và tính chi tiết affix, CT05, STR, ngưỡng bộ cho trường hợp có thể quá tải. Mô phỏng xác suất theo nhóm độ hiếm, không dựng đầy đủ từng instance hay mô phỏng trận. Chưa tính đổi bộ trước khi chết. Không đổi nhóm hiếm khi thay để giảm tải.

Seed 20261225, thứ tự Goblin, Orc, Slime, mỗi loài từ Normal tới Boss. Trộn chỉ số sự kiện từ 0 bằng phép cộng seed với chỉ số × 2654435761 trên 32 bit, xor dịch phải 16, nhân 0x7feb352d, xor dịch phải 15, nhân 0x846ca68b, xor dịch phải 16. Sau đó dùng LCG 32 bit (1664525, 1013904223). Ghép cặp so sánh Set từ cùng trạng thái trước khi rút đồ. Đây là phương pháp thử riêng.

### Trung bình mỗi lần chết, toàn bộ đồ còn nguyên

Đơn vị tiền là Copper. VL là số đơn vị vật liệu, gốc là đồ cơ bản mới, mặc là món đang dùng, dự là dự phòng, nuốt chỉ áp dụng Slime. Tổng là số món rơi trung bình, không phải xác suất. E là trung bình tổng các xác suất có điều kiện trên ứng viên lấy mẫu.

Loài và hạng | Tiền | VL | Gốc | Mặc | Dự | Nuốt | Tổng | E
---|---:|---:|---:|---:|---:|---:|---:|---:
Goblin Normal | 41.0943 | 0.52286 | 0.18559 | 0.63064 | 0.07862 | 0 | 0.89485 | 0.89398
Goblin Veteran | 71.87792 | 1.04822 | 0.16433 | 0.86529 | 0.06715 | 0 | 1.09677 | 1.09587
Goblin Elite | 122.95711 | 1.05149 | 0.24952 | 0.98474 | 0.05045 | 0 | 1.28471 | 1.29303
Goblin Champion | 235.91967 | 1.58769 | 0.18752 | 0.99552 | 0.03927 | 0 | 1.22231 | 1.21565
Goblin Mini Boss | 614.84918 | 2.10222 | 0.19612 | 0.85261 | 0.02649 | 0 | 1.07522 | 1.07796
Goblin Boss | 1537.52352 | 3.15781 | 0.18949 | 0.68922 | 0.01987 | 0 | 0.89858 | 0.89468
Orc Normal | 41.01031 | 0.52338 | 0.18695 | 0.62918 | 0.0775 | 0 | 0.89363 | 0.8925
Orc Veteran | 71.79556 | 1.05072 | 0.16305 | 0.86522 | 0.06875 | 0 | 1.09702 | 1.0987
Orc Elite | 122.92675 | 1.04567 | 0.24645 | 1.00042 | 0.05101 | 0 | 1.29788 | 1.29284
Orc Champion | 236.03881 | 1.57433 | 0.18473 | 0.99539 | 0.03655 | 0 | 1.21667 | 1.21587
Orc Mini Boss | 616.57896 | 2.09747 | 0.19793 | 0.85378 | 0.02719 | 0 | 1.0789 | 1.07878
Orc Boss | 1536.78361 | 3.15205 | 0.18708 | 0.68392 | 0.01956 | 0 | 0.89056 | 0.89377
Slime Normal | 41.06778 | 0.20055 | 0 | 0 | 0 | 0.01809 | 0.01809 | 0.01843
Slime Veteran | 71.99944 | 0.40014 | 0 | 0 | 0 | 0.03351 | 0.03351 | 0.03296
Slime Elite | 123.16318 | 0.40015 | 0 | 0 | 0 | 0.06473 | 0.06473 | 0.06472
Slime Champion | 235.39507 | 0.6011 | 0 | 0 | 0 | 0.09118 | 0.09118 | 0.09305
Slime Mini Boss | 616.93239 | 0.80257 | 0 | 0 | 0 | 0.14635 | 0.14635 | 0.14693
Slime Boss | 1537.74204 | 1.19874 | 0 | 0 | 0 | 0.18877 | 0.18877 | 0.18962

### Xác suất theo lần chết và thời gian chờ

% có ít nhất một Legendary, Set, một trong hai hoặc không có trang bị. Không cộng hai xác suất khi trùng. Ba cột cuối là 1/p từ tần suất quan sát, giả định các lần thử độc lập cùng phân bố. Dấu — là không ước lượng được từ mẫu. Normal và Veteran thực sự có trọng số 0 cho cả hai trong mô hình này, còn 0 quan sát ở hạng khác không chứng minh bất khả thi.

Loài và hạng | Legendary % | Set % | Một trong hai % | Không đồ % | Lần/Legendary | Lần/Set | Lần/một trong hai
---|---:|---:|---:|---:|---:|---:|---:
Goblin Normal | 0 | 0 | 0 | 38.252 | — | — | —
Goblin Veteran | 0 | 0 | 0 | 30.99 | — | — | —
Goblin Elite | 0.088 | 0.003 | 0.091 | 25.722 | 1136.4 | 33333.3 | 1098.9
Goblin Champion | 0.448 | 0.041 | 0.489 | 27.768 | 223.2 | 2439 | 204.5
Goblin Mini Boss | 1.857 | 0.266 | 2.12 | 32.654 | 53.9 | 375.9 | 47.2
Goblin Boss | 4.131 | 0.853 | 4.952 | 39.579 | 24.2 | 117.2 | 20.2
Orc Normal | 0 | 0 | 0 | 38.296 | — | — | —
Orc Veteran | 0 | 0 | 0 | 31.108 | — | — | —
Orc Elite | 0.098 | 0.01 | 0.108 | 25.26 | 1020.4 | 10000 | 925.9
Orc Champion | 0.445 | 0.042 | 0.487 | 27.932 | 224.7 | 2381 | 205.3
Orc Mini Boss | 1.906 | 0.236 | 2.135 | 32.714 | 52.5 | 423.7 | 46.8
Orc Boss | 4.222 | 0.823 | 5.011 | 39.923 | 23.7 | 121.5 | 20
Slime Normal | 0 | 0 | 0 | 98.191 | — | — | —
Slime Veteran | 0 | 0 | 0 | 96.649 | — | — | —
Slime Elite | 0.006 | 0 | 0.006 | 93.77 | 16666.7 | — | 16666.7
Slime Champion | 0.028 | 0.005 | 0.033 | 91.409 | 3571.4 | 20000 | 3030.3
Slime Mini Boss | 0.218 | 0.03 | 0.248 | 86.365 | 458.7 | 3333.3 | 403.2
Slime Boss | 0.854 | 0.205 | 1.058 | 82.49 | 117.1 | 487.8 | 94.5

Ví dụ với Slime Elite, xác suất một ứng viên Set trúng ở cấp đủ điều kiện là 0,002 × 0,005. Trên cấp đều, xác suất mỗi lần chết = 25/40 × 0,35 × [1 − ((1−0,00001) + (1−0,00001)²)/2], khoảng 0,000328%, tức khoảng 304.763 lần một món. Không nên cân bằng theo riêng một mẫu hiếm.

### Độ nhạy và sức chứa

Bốn cột đầu là tổng số trang bị rơi trung bình khi từng món đang mặc bị hủy độc lập theo kịch bản. Dùng cùng lượt thử giữa các cột. Không phá đồ dự phòng, đồ nuốt hoặc đồ cơ bản mới. Đây không phải xác suất hỏng trong game. Kỳ vọng khi tỉ lệ hủy d bằng phần khác cộng (1−d) × phần mặc. Cột ô là số ô [kho vật liệu](../inventory/material-stash.md) trung bình sau 100 lần hạ cùng loài và hạng, từ kho trống, 1.000 nhóm, không bán. Tải là % quá tải trước và sau nhận biết có mang dự phòng.

Loài và hạng | 0% | 25% | 50% | 75% | Ô | Tải trước % | Tải sau %
---|---:|---:|---:|---:|---:|---:|---:
Goblin Normal | 0.89485 | 0.73754 | 0.58192 | 0.42351 | 1 | 0.003 | 0
Goblin Veteran | 1.09677 | 0.88038 | 0.66362 | 0.44815 | 1.684 | 0.067 | 0.007
Goblin Elite | 1.28471 | 1.03904 | 0.79045 | 0.54518 | 1.686 | 0.382 | 0.048
Goblin Champion | 1.22231 | 0.9745 | 0.72499 | 0.47507 | 2.005 | 0.724 | 0.112
Goblin Mini Boss | 1.07522 | 0.8624 | 0.64898 | 0.43591 | 2.768 | 0.82 | 0.171
Goblin Boss | 0.89858 | 0.72689 | 0.55446 | 0.38257 | 3.823 | 0.633 | 0.207
Orc Normal | 0.89363 | 0.73459 | 0.57698 | 0.42046 | 1 | 0 | 0
Orc Veteran | 1.09702 | 0.88265 | 0.66284 | 0.44511 | 1.698 | 0 | 0
Orc Elite | 1.29788 | 1.0512 | 0.80294 | 0.55049 | 1.675 | 0 | 0
Orc Champion | 1.21667 | 0.9676 | 0.71804 | 0.46922 | 2.002 | 0 | 0
Orc Mini Boss | 1.0789 | 0.86509 | 0.65169 | 0.439 | 2.771 | 0 | 0
Orc Boss | 0.89056 | 0.71875 | 0.54873 | 0.37794 | 3.821 | 0 | 0
Slime Normal | 0.01809 | 0.01809 | 0.01809 | 0.01809 | 8.575 | 0 | 0
Slime Veteran | 0.03351 | 0.03351 | 0.03351 | 0.03351 | 9.74 | 0 | 0
Slime Elite | 0.06473 | 0.06473 | 0.06473 | 0.06473 | 9.763 | 0 | 0
Slime Champion | 0.09118 | 0.09118 | 0.09118 | 0.09118 | 9.914 | 0 | 0
Slime Mini Boss | 0.14635 | 0.14635 | 0.14635 | 0.14635 | 9.976 | 0 | 0
Slime Boss | 0.18877 | 0.18877 | 0.18877 | 0.18877 | 9.991 | 0 | 0

### Đối chiếu lý thuyết

Với cấp trung bình 20,5, dùng trung điểm [khoảng tiền](../economy/currency.md). Mỗi lượt tai có kỳ vọng 0,525, mỗi lượt lõi 0,2. Dùng xác suất cơ bản có điều kiện theo cấp và số lượt hoặc quyền sở hữu Slime. Không dùng các số này làm bảng cân bằng mới.

Hạng | Copper | Tai | Lõi | Đồ gốc hình người | Đồ nuốt rơi
---|---:|---:|---:|---:|---:
Normal | 41 | 0.525 | 0.2 | 0.18660 | 0.01866
Veteran | 71.75 | 1.050 | 0.4 | 0.16320 | 0.03264
Elite | 123 | 1.050 | 0.4 | 0.24916 | 0.06540
Champion | 235.75 | 1.575 | 0.6 | 0.18657 | 0.09328
Mini Boss | 615 | 2.100 | 0.8 | 0.19626 | 0.14719
Boss | 1537.5 | 3.150 | 1.2 | 0.18952 | 0.18952

Khi trộn đủ 10 màu và 2 loại tai, mỗi mã một chồng đã dùng 12/16 ô. Các chồng thứ hai có thể lấp phần còn lại. Không tự bán hoặc xóa lượng dư. Hạng cao tăng giá trị hiếm nhưng có thể giảm số món so với Elite. Chưa có giá mua bán hoặc nguồn tiêu tiền để kết luận lạm phát. Xem [so sánh Set và tải](enemy-equipment-generation.md) trước khi duyệt thay đổi.

## Phạm vi xác minh

Kiểm tra toán học và mô hình trạng thái ngoại tuyến cho 240 cặp hạng–cấp, quy đổi và số dư ví, 12 mã vật liệu, kho kín và nhặt một phần, tách chồng, chuyển instance có Trait hoặc Set, ID trùng và món vỡ, hạn theo nguồn, mở menu, hủy hoặc lỗi chuyển cảnh, cảnh báo và chuyển thành công. Đối chiếu nhịp Breath tại 12/30/60/144 FPS và khóa sự kiện Elastic Strike. Chưa kiểm thử giao diện, lưu hoặc chiến đấu trong game.

Giới hạn mô phỏng trang bị dự phòng: dùng bộ phụ theo lớp khi khác bộ chính, dùng số mảnh hiện tại để xấp xỉ chấp nhận ứng viên dự phòng. Không tính các mảnh dự phòng vào kết quả bộ đang mặc. Các kịch bản hủy là thử độ nhạy độc lập, không mô phỏng chuỗi hao thực tế.
