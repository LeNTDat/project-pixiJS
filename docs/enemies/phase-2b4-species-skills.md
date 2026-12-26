# Phase 2B.4 — Slime và Fire Dragon

## Hành động và dữ liệu

Runtime giữ nguyên atlas Slime mười màu, clip Dragon, projectile và các mốc hoạt ảnh sẵn có. Healing Pulse dùng hiệu ứng healing_pulse có sẵn. Telegraph và vùng Poison Pool được vẽ bằng PixiJS. Không xuất master Aseprite mới.

| Slime | Skill | Kết quả |
| --- | --- | --- |
| Green | Elastic Strike | Clip co giãn, Physical, 7 Stamina Damage |
| Blue | Water Splash | Clip phun, Water và Wet theo ngưỡng |
| Red | Flame Burst | Clip Body Slam, Fire trong vùng |
| Yellow | Electric Pulse | Clip Body Slam, Electric tích Paralyze |
| Purple | Poison Pool | Vùng Earth tại điểm chạm đất, tích Poison theo từng nhịp |
| Orange | Earth Prison | Clip Elastic, Earth tích Bind |
| Cyan | Frost Nova | Clip Body Slam, Ice tích Slow và Frozen |
| White | Wind Blast | Clip phun, Wind tích Blind và tăng lực đẩy |
| Pink | Healing Pulse | 600 ms, hồi 10%, tầm 180, CD 8 giây, kiểm tra lại mục tiêu sống dưới 70% lúc hoàn tất |
| Black | Life Absorption | Nội tại Physical 10%, cộng EM04 thành 15% nếu modifier được gán. Tính từ HP thực mất |

| Fire Dragon | Kết quả |
| --- | --- |
| Bite, Claw, Tail Sweep, Ground Slam | Clip có sẵn và Stamina Damage 25, 20, 30, 40 |
| Fire Breath | Dùng neo miệng. Mỗi 250 ms trong vùng active, 3 Stamina Damage trên nhịp trúng |
| Fire Projectile | Clip Fireball và projectile Fire hiện có. Stamina Damage riêng để 0 tạm thời vì chưa có giá trị đã duyệt |
| Wing Gust, Dragon Roar | Chưa có clip chiến đấu, sự kiện và thông số cần thiết |

Tail Sweep lấy vùng trúng từ tọa độ đuôi của từng frame active. Các tọa độ active trong atlas hiện ở phía trước sau khi đuôi xoay qua thân. Dragon có thể chọn Sweep khi mục tiêu ở phía sau và xoay trước cam kết. Atlas hiện không mô tả một cú quét trúng phía sau trong lúc vẫn giữ nguyên facing.

## Thông số tạm

Cấu hình tập trung trong enemyNaturalSkills.ts. Các Skill tấn công Slime tiêu 8 Stamina, 5 Mana với nguyên tố và 0 Mana với Green. CD 3 giây với Green, 5 với Purple, 4 với các màu nguyên tố khác. Các bán kính vùng từ 55 đến 60 px. Poison Pool tồn tại 2 giây, đánh tối đa bốn nhịp cách 500 ms với 35% damage cơ bản mỗi nhịp. Wind Blast thêm 5 điểm lực đẩy thô. Fire Projectile tạm dùng tầm 460, 20 Stamina, 10 Mana và hồi 550 ms. Các giá trị tạm cần được duyệt riêng.

## Kiểm tra

Chrome chạy AI tự động cho từng màu Slime ở hai phía Player. Pink hồi HP và Black hồi qua đòn trúng. Fire Dragon thử sáu đòn từ Developer Enemy Library; AI tự chọn được Fire Breath và Fire Projectile trong ca đánh xa. Nhóm trộn 5, 10 và 20 Humanoid/Slime ở Chrome headless 1280×720 có trung vị 6,9 ms và p95 khoảng 7,1 ms trong phép đo ngắn 90 mẫu, khi tắt sát thương lên Player. Không đo bộ nhớ.

280 kiểm thử đạt. Có test cho mười Slime, Black trên đòn trúng, Block, Perfect Block, Dodge và mục tiêu còn ít HP. Fire Breath được thử bước cập nhật 16, 61 và 275 ms, ba nhịp mỗi lượt, cũng như vượt qua hướng cố định, ngắt và chết. TypeScript và production build đạt.

Chưa rà từng frame animation hoặc xác minh mọi tình huống Dragon trong Chrome. Các ca vượt hướng, ngắt và chết được xác nhận bằng test tự động. Fire Dragon chỉ xuất hiện trong Developer Enemy Library. Wing Gust, Dragon Roar và các thông số tạm là các mục còn mở trước khi duyệt đầy đủ.
