# Goblin và Orc Magic Combat — kiểm tra Phase 2B.3

Các lượt dưới đây chạy trong scene PixiJS ở Chrome, không gọi Manual Cast. Mỗi nhóm loài và class chạy ít nhất 30 giây đồng hồ combat. Nhóm cấp 30 Mini Boss có ba loadout tương thích cho mỗi Tier 3 và Tier 5, Mana đầy khi spawn. Đặt caster ở hai phía và các khoảng cách ban đầu 80, 101 và 122 px. Nhóm Shaman có một đồng minh bị thương. HP Player được tăng trong phiên kiểm tra để giữ encounter hoạt động. Số lượt thử basic là số cơ hội quyết định trong tầm và hết cooldown. Số lượt thử Skill là số lần AI gửi yêu cầu cho Skill đã sở hữu.

| Loài | Class | Tier | Loadout | Thử basic | Cast basic | Thử Skill | Cast Skill | Đạn | Sự kiện sát thương | Hồi máu | Quyết định/từ chối Skill gần nhất |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Goblin | Mage | 3 | wand | 17 | 17 | 91 | 6 | 23 | 19 | 0 | Skill on cooldown |
| Goblin | Mage | 3 | spellbook | 21 | 21 | 48 | 3 | 21 | 17 | 0 | Skill on cooldown |
| Goblin | Mage | 3 | staff | 15 | 15 | 54 | 3 | 15 | 14 | 0 | Skill on cooldown |
| Goblin | Mage | 5 | wand | 17 | 9 | 49 | 4 | 13 | 13 | 0 | Eligible at AI decision |
| Goblin | Mage | 5 | spellbook | 22 | 10 | 54 | 2 | 10 | 10 | 0 | Skill on cooldown |
| Goblin | Mage | 5 | staff | 14 | 6 | 61 | 2 | 6 | 8 | 0 | Skill on cooldown |
| Goblin | Shaman | 3 | staff1 | 20 | 20 | 88 | 2 | 20 | 15 | 2 | No living ally below 70% HP in range |
| Goblin | Shaman | 3 | staff | 15 | 15 | 103 | 3 | 14 | 10 | 0 | Skill on cooldown |
| Goblin | Shaman | 3 | spellbook | 20 | 20 | 73 | 3 | 20 | 18 | 0 | Skill on cooldown |
| Goblin | Shaman | 5 | staff1 | 30 | 11 | 72 | 2 | 11 | 11 | 2 | Skill on cooldown |
| Goblin | Shaman | 5 | staff | 28 | 8 | 74 | 2 | 8 | 8 | 0 | Skill on cooldown |
| Goblin | Shaman | 5 | spellbook | 36 | 11 | 82 | 1 | 11 | 11 | 0 | Target out of range |
| Orc | Mage | 3 | wand | 14 | 14 | 146 | 6 | 19 | 16 | 0 | Skill on cooldown |
| Orc | Mage | 3 | spellbook | 17 | 17 | 107 | 3 | 16 | 13 | 0 | Skill on cooldown |
| Orc | Mage | 3 | staff | 10 | 10 | 176 | 3 | 9 | 7 | 0 | Skill on cooldown |
| Orc | Mage | 5 | wand | 26 | 11 | 70 | 4 | 15 | 15 | 0 | Skill on cooldown |
| Orc | Mage | 5 | spellbook | 26 | 11 | 96 | 2 | 11 | 11 | 0 | Skill on cooldown |
| Orc | Mage | 5 | staff | 10 | 5 | 122 | 2 | 5 | 7 | 0 | Skill on cooldown |
| Orc | Shaman | 3 | staff1 | 16 | 16 | 137 | 2 | 16 | 12 | 2 | No living ally below 70% HP in range |
| Orc | Shaman | 3 | staff | 11 | 11 | 172 | 3 | 10 | 5 | 0 | Skill on cooldown |
| Orc | Shaman | 3 | spellbook | 15 | 15 | 157 | 3 | 15 | 12 | 0 | Skill on cooldown |
| Orc | Shaman | 5 | staff1 | 36 | 11 | 96 | 2 | 11 | 11 | 2 | Skill on cooldown |
| Orc | Shaman | 5 | staff | 22 | 6 | 123 | 2 | 6 | 6 | 0 | Skill on cooldown |
| Orc | Shaman | 5 | spellbook | 33 | 10 | 116 | 1 | 10 | 10 | 0 | Target out of range |

## Shaman đơn độc và Auto Spawn hạng Normal

| Loài | Class | Kịch bản | Thử basic | Cast basic | Thử Skill | Cast Skill | Đạn | Sát thương | Hồi máu |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Goblin | Shaman | Shaman đơn độc, Tier 5 | 69 | 21 | 69 | 0 | 21 | 21 | 0 |
| Orc | Shaman | Shaman đơn độc, Tier 5 | 63 | 20 | 63 | 0 | 19 | 19 | 0 |
| Orc | Shaman | Auto Spawn Normal | 590 | 24 | 0 | 0 | 23 | 23 | 0 |
| Goblin | Mage | Auto Spawn Normal | 76 | 45 | 0 | 0 | 45 | 44 | 0 |

Auto Spawn được kiểm tra qua nút trạng thái sinh Enemy của scene với RNG cố định để chọn nhánh caster. Normal tiếp tục dùng basic theo chính sách sở hữu Skill hiện tại.
