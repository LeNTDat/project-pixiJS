# Kháng nguyên tố của địch V1

Mặc định đã duyệt, có thể điều chỉnh. Chỉ dùng sáu nguyên tố. Mỗi mũi tên chỉ nguyên tố bên trái khắc bên phải.

Fire → Earth → Electric → Wind → Ice → Water → Fire

## Kháng bẩm sinh

| Element | Goblin | Orc |
|---|---:|---:|
| Earth | +10% | +15% |
| Fire | -10% | +10% |
| Water | 0% | 0% |
| Ice | 0% | -10% |
| Wind | +10% | 0% |
| Electric | 0% | -10% |

| Slime | Resistance | Weakness |
|---|---|---|
| Green | None | None |
| Blue | Water +50% | Ice -30% |
| Red | Fire +50% | Water -30% |
| Yellow | Electric +50% | Earth -30% |
| Purple | Earth +50% | Fire -30% |
| Orange | Earth +50% | Fire -30% |
| Cyan | Ice +50% | Wind -30% |
| White | Wind +50% | Electric -30% |
| Pink | None | None |
| Black | None | None |

Theo [lớp Dragon](enemy-class.md), cộng 70% cho nguyên tố cùng loại và −25% cho nguyên tố khắc nó. Ví dụ Fire Dragon nhận Fire +70%, Water −25%. Mọi ô không nêu bằng 0. Physical tách riêng. Không dùng Magical Defense.

## Tính theo kênh

Cộng theo điểm phần trăm rồi chặn đúng một lần:

- R = clamp(bẩm sinh + đồ đang trang bị + modifier đang hiệu lực + buff/debuff tạm thời, −75, 85).
- Sát thương nguyên tố nhận = sát thương kênh × (1 − R/100). Điểm yếu trong bảng đã thể hiện tương khắc. Không nhân thêm hệ số affinity, kể cả khi kháng bị triệt tiêu.
- Physical dùng sát thương × 100/(100 + Armor hiệu lực) theo rules.ts. Đòn hỗn hợp tách từng kênh, cộng lại trước Block. Không áp Armor lên nguyên tố. Giữ xử lý tích trạng thái riêng.
- Khi đổi, tháo hoặc mất hiệu lực trang bị, tính lại từ nguồn hiện hành. Chỉ tính mỗi bonus hợp lệ của Goblin/Orc một lần. Không thêm trường đồ. EM11 theo [danh mục](enemy-rank.md).

## Khác biệt khi tích hợp sau này

src/pixi/rules.ts đang chặn ở −50…80 và src/pixi/elements.ts có hệ số 1,25/0,75 cho affinity khác neutral. Địch V1 chỉ dùng R nêu trên. Không thay công thức người chơi.

Ví dụ kiểm tra với giá trị đồ và debuff giả lập. Orc kháng Earth 15, đồ +20, EM11 +15, debuff −10 cho R=40. Tháo đồ còn 20. Với Armor 100, đòn 100 Physical + 100 Water vào Red Slime gây 50 + 130 = 180 trước Block.
