# Thuộc tính địch V1

Chỉ áp dụng cho địch cấp nguyên 1–40. Mặc định đã duyệt, cho phép cân chỉnh trừ các đề xuất ghi riêng. Cấp lấy từ [điểm](../world/world-region.md) theo [quần thể](enemy-spawn.md), độc lập với người chơi. Loài, lớp, cấp, hạng, AI Tier, trang bị, modifier, [phe](enemy-faction.md) và [lãnh địa](enemy-settlement.md) là chín thành phần độc lập. Chỉ ba thành phần đầu tạo thuộc tính tự nhiên.

## Giá trị gốc và ngân sách

| Species | CON | STR | AGI | DEX | INT |
|---|---:|---:|---:|---:|---:|
| Slime | 4 | 3 | 3 | 3 | 3 |
| Goblin | 6 | 6 | 13 | 12 | 7 |
| Orc | 15 | 16 | 6 | 6 | 4 |
| Dragon | 25 | 25 | 12 | 12 | 20 |

| Species | Points per Level | Level 1 total | Level 40 total |
|---|---:|---:|---:|
| Slime | 2 | 16 | 94 |
| Goblin | 4 | 44 | 200 |
| Orc | 4 | 47 | 203 |
| Dragon | 6 | 94 | 328 |

Tổng kiểm tra ở hai đầu là kết quả tính. Vai trò của năm thuộc tính được triển khai trong [công thức dẫn xuất](enemy-scaling.md).

## Phân bổ tích lũy

Ngân sách N = (cấp − 1) × điểm mỗi cấp. Bắt đầu với năm bộ đếm tăng trưởng a bằng 0. Với mỗi điểm k từ 1 đến N, chọn chỉ số i có **k × wᵢ − 100 × aᵢ** lớn nhất, w là số phần trăm nguyên. Nếu hòa, ưu tiên CON → STR → AGI → DEX → INT. Chỉ tăng aᵢ đã chọn thêm 1. Cộng từng bộ đếm vào gốc loài. Không đặt lại nợ phân bổ khi qua cấp mới. Từ chối hồ sơ có trọng số âm hoặc tổng khác 100.

Đề xuất kỹ thuật này dùng cùng một chuỗi cho mọi cấp cùng loài và lớp. Mỗi bước cấp đúng một điểm, mọi cấp sau giữ nguyên tiền tố của cấp trước. Ví dụ Green cấp 2 nhận CON rồi STR, đạt (5,4,3,3,3).

## Goblin và Orc

| Class | CON | STR | AGI | DEX | INT |
|---|---:|---:|---:|---:|---:|
| Warrior | 30% | 35% | 15% | 15% | 5% |
| Defender | 45% | 30% | 10% | 10% | 5% |
| Berserker | 25% | 45% | 20% | 5% | 5% |
| Knight | 35% | 30% | 15% | 15% | 5% |
| Spearman | 25% | 30% | 20% | 20% | 5% |
| Rogue | 15% | 20% | 35% | 25% | 5% |
| Assassin | 10% | 25% | 35% | 25% | 5% |
| Brawler | 30% | 35% | 25% | 5% | 5% |
| Archer | 15% | 10% | 25% | 45% | 5% |
| Marksman | 15% | 15% | 15% | 50% | 5% |
| Mage | 10% | 5% | 15% | 20% | 50% |
| Shaman | 20% | 5% | 10% | 20% | 45% |

## Slime

| Slime | CON | STR | AGI | DEX | INT |
|---|---:|---:|---:|---:|---:|
| Green | 35% | 35% | 15% | 10% | 5% |
| Blue | 25% | 5% | 15% | 15% | 40% |
| Red | 15% | 5% | 15% | 15% | 50% |
| Yellow | 10% | 5% | 35% | 20% | 30% |
| Purple | 25% | 5% | 10% | 15% | 45% |
| Orange | 50% | 10% | 5% | 5% | 30% |
| Cyan | 25% | 5% | 10% | 20% | 40% |
| White | 10% | 5% | 40% | 20% | 25% |
| Pink | 45% | 15% | 10% | 5% | 25% |
| Black | 30% | 45% | 15% | 5% | 5% |

Tên màu tham chiếu [lớp, sát thương và hiệu ứng gốc](enemy-class.md). Giữ Healing Pulse, Life Absorption và cộng EM04 đúng một lần. Tăng INT không chuyển đòn Physical thành nguyên tố.

## Dragon — đã duyệt, 6 điểm mỗi cấp

| Dragon | CON | STR | AGI | DEX | INT |
|---|---:|---:|---:|---:|---:|
| Earth Dragon | 40% | 30% | 5% | 5% | 20% |
| Fire Dragon | 25% | 25% | 10% | 10% | 30% |
| Sea Dragon | 30% | 15% | 10% | 10% | 35% |
| Frost Dragon | 30% | 15% | 5% | 10% | 40% |
| Wind Dragon | 15% | 15% | 35% | 15% | 20% |
| Storm Dragon | 15% | 20% | 25% | 15% | 25% |

Sea, Frost và Storm lần lượt dùng Water, Ice và Electric. Chỉ cân bằng ngoại tuyến, không mở trận.
