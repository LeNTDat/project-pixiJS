# Bảng thử phần thưởng V1

| Rank | Material Rolls | Base Equipment Rolls | Special Rolls |
|---|---:|---:|---:|
| Normal | 1 | 1 | 0 |
| Veteran | 2 | 1 | 0 |
| Elite | 2 | 2 | 1 |
| Champion | 3 | 2 | 1 |
| Mini Boss | 4 | 3 | 2 |
| Boss | 6 | 4 | 3 |

Mỗi lượt là cơ hội độc lập, có thể trượt. [Tiền](../economy/currency.md) và đồ địch sở hữu ngoài ngân sách lượt. [Vật liệu](../economy/monster-materials.md) theo loài. Special chỉ giữ ngân sách, không sinh vật phẩm giả. [Slime](slime-swallowed-equipment.md) thay lượt đồ cơ bản bằng danh sách đã nuốt.

## Ứng viên trang bị cơ bản

Không tìm thấy bảng chọn độ hiếm riêng đã duyệt. **Giả định chờ duyệt** dùng trọng số [độ hiếm trang bị theo hạng](enemy-equipment-generation.md) cho mỗi lượt, bỏ Set khi cấp dưới 16, chuẩn hóa sau lọc. Không áp hạn mức đồ đang mặc, hệ số hoàn thành bộ hay hệ số hiếm bổ sung. Runes bị loại. Chọn đều định nghĩa hợp lệ trong nhóm đã chọn cho mô hình tham chiếu, không yêu cầu địch có thể mặc món rơi.

Sau khi chọn độ hiếm, dùng cột Base của [bảng xác suất theo ứng viên](enemy-equipment-loot.md) đúng một lần. Không chuẩn hóa cột này. Trượt thì kết thúc lượt. Khi trúng tạo ID mới duy nhất bằng catalog và createInstance, kiểm tra cấp yêu cầu không vượt cấp địch, vật liệu, Grade, affix, Trait và dữ liệu cố định của Set theo [quy trình sinh](enemy-equipment-generation.md). Không sao chép món vỡ. Độ bền đồ cơ bản mới đề xuất giữ mặc định của hàm tạo. Đồ đã nuốt và đồ đang sở hữu giữ instance riêng.

Xác suất hiệu dụng mỗi lượt = tổng (trọng số sau lọc × xác suất chấp nhận tương ứng). Hai cột cuối chỉ tính phần Legendary và Set khi đủ cấp. Dưới cấp 16, Set bằng 0 và Legendary được chuẩn hóa tương tự.

Hạng | Cấp 1–15 | Cấp 16–40 | Legendary | Set
---|---:|---:|---:|---:
Normal | 18.6600% | 18.6600% | 0.0000% | 0.0000%
Veteran | 16.3200% | 16.3200% | 0.0000% | 0.0000%
Elite | 12.4729% | 12.4490% | 0.0080% | 0.0010%
Champion | 9.3838% | 9.2950% | 0.0300% | 0.0050%
Mini Boss | 6.7368% | 6.4250% | 0.1000% | 0.0250%
Boss | 5.1765% | 4.4750% | 0.2000% | 0.0750%

Ví dụ Normal có nhiều Common nên tổng tỉ lệ thành công một lần thử cao hơn Boss. So sánh cả số lượt và xác suất từng độ hiếm trước khi điều chỉnh.
