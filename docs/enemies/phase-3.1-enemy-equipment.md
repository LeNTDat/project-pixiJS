# Phase 3.1 — Enemy Equipment Generation

Phase 2C đã qua 322 test và được tiếp tục theo yêu cầu Phase 3.1. Trang bị được sinh khi spawn humanoid tự động. Developer Enemy Library có thể kích hoạt cùng generator bằng seed cho một lần spawn kiểm thử.

## Sinh và dùng trang bị

- Generator lọc catalog theo Class, vũ khí chính, tay phụ, đạn và cấp yêu cầu. Goblin và Orc dùng cùng bảng đã duyệt, theo lớp đang spawn. Slime và Dragon giữ hành vi và chỉ số tự nhiên.
- Mỗi Enemy sở hữu một tập `ItemInstance` riêng. Seed tái lập các lựa chọn và giá trị roll. Mỗi lần spawn tạo ID riêng. Level dùng dải 1–40. Tier được giữ cho runtime. Các lượt chọn riêng theo Tier cho vũ khí dự phòng và xử lý quá tải thuộc phase sau.
- Main Hand chọn hồ sơ hợp lệ. Defender bắt buộc có Shield hoặc Big Shield. Hai tay và Dual Dagger khóa tay phụ, với ngoại lệ bao tên/bolt phù hợp. Mage và Shaman dùng vũ khí phép, với Orb hoặc Spellbook hợp lệ ở tay phụ nếu mở ô. Combat dùng atlas hiện có theo vũ khí thực tế. Block yêu cầu khiên và Skill dùng kiểm tra weapon/off-hand đã có.
- Trọng số slot, vật liệu, rarity, trần Legendary và suy giảm khi chọn mảnh Set khớp bảng đã duyệt. Lọc ứng viên trước khi chuẩn hóa trọng số. Nếu Set bị từ chối, thử đúng một lượt với rarity thường hợp lệ. Runes bị loại khỏi bảng ngẫu nhiên. Set giữ dòng cố định và hai enchantment. Legendary lưu metadata Trait từ generator dùng chung.
- Độ bền khởi tạo theo số nguyên trong đoạn Rank, từ **20–65%** đến **70–95%**. Max dùng quy tắc catalog, gồm Legendary ×5 và Set ×2. Ma trận tự động kiểm tra hai biên trên mọi món sinh ra.
- Tính Rank trên natural stats. Phần chênh do thuộc tính, stat vũ khí theo Grade và bonus trực tiếp được cộng sau Rank. Kháng và sát thương nguyên tố giữ theo từng kênh, đồng thời lấy crit, knockback, hồi phục, hệ số di chuyển và trọng lượng từ đồ có hiệu lực. Gỡ giáp hoặc phụ kiện tính lại từ gốc và chặn tài nguyên hiện tại theo giới hạn mới. Hai ô tay giữ theo bộ chính đã chốt ở Phase 3.1. Trait và Set Resonance hiện chỉ là metadata.

## Đối chiếu 600.000 loadout

Chạy `node tools/simulate-enemy-equipment.mjs 100000` với seed đầu 20261224. Mỗi Rank có 100.000 loadout trên hai loài, lấy mẫu đều 12 lớp và cấp 1–40, luân phiên năm Tier. Script dùng thẳng generator runtime và catalog hiện hành. Bảng ghi mẫu lịch sử → runtime. Món, Legendary và Set là số trung bình trên một loadout. Số mảnh trùng đếm tích lũy theo bộ lớn nhất của mỗi loadout.

| Rank | Món | Legendary | Set | Bền (%) | ≥2 mảnh | ≥3 mảnh | Đủ bộ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Normal | 2.6734 → 2.66936 | 0 → 0.00000 | 0 → 0.00000 | 42.444 → 42.459 | 0 → 0 | 0 → 0 | 0 → 0 |
| Veteran | 4.16523 → 4.16815 | 0 → 0.00000 | 0 → 0.00000 | 52.486 → 52.444 | 0 → 0 | 0 → 0 | 0 → 0 |
| Elite | 6.12212 → 6.12742 | 0.04769 → 0.04872 | 0.00624 → 0.00676 | 59.983 → 59.985 | 0 → 0 | 0 → 0 | 0 → 0 |
| Champion | 8.06679 → 8.06203 | 0.24085 → 0.24048 | 0.04639 → 0.04628 | 67.472 → 67.455 | 11 → 13 | 0 → 0 | 0 → 0 |
| Mini Boss | 9.74626 → 9.75215 | 0.98041 → 0.98327 | 0.27745 → 0.27812 | 74.998 → 75.018 | 414 → 401 | 2 → 2 | 5 → 7 |
| Boss | 10.65274 → 10.65389 | 2.28226 → 2.27957 | 0.91468 → 0.91155 | 82.482 → 82.469 | 4172 → 4276 | 84 → 98 | 50 → 54 |

Runtime không ghi nhận loadout có bốn mảnh cùng Set trở lên. Boss có 4.276 trường hợp từ hai mảnh, tăng 104 trên 100.000, và 98 trường hợp từ ba mảnh, tăng 14. Chênh lệch số món trung bình lớn nhất là 0,00589 ở Mini Boss. Các mẫu dùng generator thực với trình tự RNG và điều kiện catalog hiện hành. Kết quả lịch sử là số liệu đối chiếu thống kê. Kỳ vọng rơi trong bảng cũ thuộc Phase 4.

| Rank | Common | Uncommon | Rare | Legendary | Set |
| --- | ---: | ---: | ---: | ---: | ---: |
| Normal | 83.96% | 15.05% | 0.99% | 0.00% | 0.00% |
| Veteran | 59.92% | 32.10% | 7.98% | 0.00% | 0.00% |
| Elite | 25.09% | 50.13% | 23.88% | 0.80% | 0.11% |
| Champion | 10.02% | 35.16% | 51.27% | 2.98% | 0.57% |
| Mini Boss | 0.00% | 20.42% | 66.64% | 10.08% | 2.85% |
| Boss | 0.00% | 5.40% | 64.65% | 21.40% | 8.56% |

Tỷ lệ trên là kết quả sau ràng buộc cấp, loại slot và tập ứng viên, bao gồm cả trần Legendary và lượt thay thế Set. Kiểm thử không phát hiện món vượt cấp, Grade sai, tràn giới hạn Legendary hoặc tay phụ sai loại.

## Developer Enemy Library và gameplay

Mở `/dashboard?enemy-lab` trong bản dev. Dùng Species, Class, Level, Rank và Tier hiện có, sau đó mở Equipment Generation để đặt seed, Generate hoặc Regenerate. Có nút chọn sinh ngẫu nhiên cho Spawn Enemy và Spawn Group. Inspector xem đủ 11 ô, định nghĩa và ID, vật liệu, Grade, rarity, cấp yêu cầu, affix, Set, Trait, độ bền và tải. Regenerate thay Enemy đang chọn bằng một thể hiện mới ở điểm spawn. Cùng seed tái lập roll và cấp ID mới.

Browser Chrome chạy scene PixiJS với seed 1, Elite cấp 20. Goblin Defender dùng Mace và Big Shield, đánh cận chiến với sáu món. Goblin Archer dùng Bow và bắn đạn vật lý với năm món, HP 270 → 274. Orc Mage dùng Staff 1H và bắn phép Electric với năm món, HP 330 → 334. Lượt Defender giữ HP 500 → 500 và có trang bị phòng thủ. Browser kiểm tra Regenerate tái lập roll và save Player giữ nguyên. Developer Item Library tiếp tục qua phép thử năm tab. Bản production mở đúng scene và không tải hai lab khi dùng URL phát triển.

## Tệp và trạng thái

- `src/pixi/enemyEquipment.ts` chứa generator theo đặc tả, dùng lại factory của catalog.
- `src/pixi/enemyStats.ts`, `src/pixi/enemies.ts`, `src/pixi/encounter.ts` ghép loadout vào spawn, AI, stat và đòn đánh. `src/pixi/inventory.ts` cho phép đọc bonus và tải tiêu chuẩn riêng với hiệu ứng đặc biệt.
- `src/components/EnemyLibrary.tsx` bổ sung điều khiển và Inspector ở bản dev.
- `tests/enemyEquipment.test.mjs` kiểm tra 28.800 tổ hợp cùng seed, tính riêng instance, loại trừ Slime/Dragon và tách stat. `tests/enemyHumanoidSkills.test.mjs` xác nhận caster tự động dùng một vũ khí phép hợp lệ. Toàn bộ **325 test đạt**. TypeScript và production build đạt, Vite có cảnh báo kích thước chunk.
- `tools/simulate-enemy-equipment.mjs` tái lập mẫu thống kê. Báo cáo này lưu kết quả và giới hạn xác minh.

Phase 3.1 sẵn sàng để duyệt gameplay. Các atlas humanoid hiện có hiển thị hồ sơ vũ khí chung. Việc hiển thị đúng từng món sinh ra và bộ tay phụ sẽ được xét ở Phase 3.2 sau khi duyệt. Phase 3.3, 3.4 và Phase 4 chưa bắt đầu.

