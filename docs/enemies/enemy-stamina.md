# Stamina và gián đoạn của địch V1

Mặc định đã duyệt, có thể điều chỉnh. Chỉ một thanh Stamina cho hành động, phòng thủ và mất thăng bằng. Không có thanh phụ, hồi phục phụ, hệ số ổn định riêng hay khả năng giảm hao hụt do đòn đánh. Không thêm thuộc tính đồ, affix, khiên, bộ đồ hoặc dòng chi tiết vật phẩm.

## Dung lượng

| Species | Base Stamina | Regen per second |
|---|---:|---:|
| Slime | 50 | 8 |
| Goblin | 100 | 14 |
| Orc | 150 | 10 |
| Dragon | 300 | 18 |

ΔCON và ΔAGI là [thuộc tính tự nhiên](enemy-attributes.md) trừ gốc loài tương ứng. Không tính điểm từ đồ, modifier hay hiệu ứng vào hai độ tăng này.

- Tự nhiên = gốc + 1,5 × ΔCON + 0,5 × ΔAGI.
- Tối đa = tự nhiên × [hệ số Stamina của hạng](enemy-rank.md) + bonus Max Stamina hiện có hợp lệ. Áp hiệu ứng tương thích theo [thứ tự chung](enemy-scaling.md), làm tròn nửa lên đúng một lần. Giữ số lẻ khi tiêu và hồi theo thời gian. Luôn chặn lượng hiện tại trong [0, tối đa].
- Mốc đối chiếu cấp 1 không có bonus, theo thứ tự Slime/Goblin/Orc/Dragon, Mini Boss đạt 88/175/263/525.

## Chi phí hành động

| Action | Stamina Cost |
|---|---:|
| Idle | 0 |
| Walk | 0 |
| Run | 6 per second |
| Dodge | 20 |
| Light Attack | 6–10 |
| Heavy Attack | 15–25 |
| Bow Attack | 8 |
| Crossbow Attack | 6 |
| Block | Chỉ tính hao của đòn đến |
| Perfect Block | 0 |
| Magic Cast | Existing Mana cost according to Skill |

Chọn chi phí cụ thể trong khoảng bằng hồ sơ hành động. Kiểm tra lại tài nguyên trước khi bắt đầu, trừ một lần tại sự kiện cam kết. Chạy tiêu theo thời gian thực, dừng khi hết. Chặn thường tính lúc nhận đòn. Giữ yêu cầu riêng của kỹ năng, kể cả Mana. Không đổi chi phí người chơi.

## Hao Stamina do trúng đòn

| Attack Profile | Stamina Damage |
|---|---:|
| Dagger | 3 |
| Dual Dagger | 3 |
| Fist | 4 |
| Cestus | 7 |
| Sword | 8 |
| Axe | 10 |
| Mace | 12 |
| Hammer | 14 |
| Spear | 8 |
| Polearm | 12 |
| Great Sword | 18 |
| Great Axe | 22 |
| Great Hammer | 30 |
| Bow | 4 |
| Crossbow | 8 |
| Shuriken | 2 |
| Wand | 3 |
| Staff 1H | 5 |
| Staff 2H | 10 |

Các số trên thuộc hồ sơ đòn, độc lập sát thương HP, Armor, kháng nguyên tố và hệ số Damage của hạng. Không đọc từ dữ liệu sinh đồ. Một lần xử lý cho mỗi bộ (nguồn, lần thi triển, sự kiện trúng, mục tiêu). Giữ khóa xuyên khung hoạt ảnh và lần kiểm tra va chạm. Đòn nhiều nhịp và đạn phải có ID sự kiện riêng cho mỗi lần trúng hợp lệ. Nhiều kênh sát thương của cùng một nhịp dùng chung khóa. Trượt hoặc né thành công không gây mất Stamina do đòn. Perfect Block hợp lệ không mất HP hay Stamina và không vỡ thủ.

### Đòn tự nhiên đã duyệt

| Species | Attack | Stamina Damage |
|---|---|---:|
| Slime | Body Slam | 5 |
| Slime | Jump Attack | 8 |
| Slime | Projectile | 3 |
| Slime | Elastic Strike | 7 |
| Goblin | Punch | 4 |
| Goblin | Kick | 6 |
| Orc | Punch | 10 |
| Orc | Heavy Punch | 16 |
| Orc | Body Charge | 20 |
| Dragon | Bite | 25 |
| Dragon | Claw | 20 |
| Dragon | Tail Sweep | 30 |
| Dragon | Ground Slam | 40 |
| Dragon | Breath | 3 per tick |

Projectile dùng cho Slime Spit. Punch theo loài thay Fist khi dùng chính hồ sơ tự nhiên, không cộng cả hai. Hồ sơ thiếu hoạt ảnh không tự mở hành động. Breath mỗi 250 ms theo đồng hồ mô phỏng, nhịp đầu sau 250 ms, xử lý từng mốc đã qua tới hết lần thở, khóa theo số thứ tự nhịp và mục tiêu, không phụ thuộc FPS. Không sinh nhịp sau khi bị hủy.

## Block và phần sát thương lọt qua

| State | HP Damage | Stamina Damage |
|---|---|---:|
| Normal Hit | Existing damage formula | 100% |
| Successful Dodge | 0 | 0% |
| Perfect Block | 0 | 0% |
| Shield Block | Existing Guard reduction | 100% |
| Big Shield Block | Existing Guard reduction | 100% |
| Spellbook Guard | Existing Guard reduction | 100% |

D là HP sau Armor hoặc kháng của từng kênh, G là tỉ lệ chặn hiện có trong [0,1], S là Stamina trước đòn, C là hao theo hồ sơ sau miễn nhiễm (bằng 0 khi được bảo vệ). Khiên giữ góc trước theo src/pixi/arsenal.ts, Spellbook 360°. Ngoài góc dùng đòn thường. Né và Perfect Block thành công bỏ qua toàn bộ phép tính.

- Thiếu = max(0, C − S). Tỉ lệ lọt r = thiếu/C nếu C > 0, ngược lại 0.
- HP mất = D × (1 − G) + D × G × r. Cộng các kênh dùng chung r, mỗi kênh có G riêng. Vì r trong [0,1], tổng không vượt đòn không chặn. Đòn thường dùng G=0.
- Stamina còn max(0, S − C) đúng một lần. Không thu thêm phí chặn theo HP như absorb của người chơi. Khi chặn thường và C > 0 làm cạn thanh thì Guard Break. S=C vẫn vỡ thủ, không lọt thêm HP. Với D=100, G=0,6, C=20, S lần lượt 30/20/10/0 thì mất 40/40/70/100 HP.

## Trạng thái tại 0

Ưu tiên tử vong, sau đó xác định nguyên nhân của lần trừ. Không tính cùng một lần trừ cho hai trạng thái.

- **Exhausted** khi tự tiêu hết. Không chạy, né hoặc khởi động hành động thiếu tài nguyên. Có thể đi bộ và dùng hành động miễn phí hợp lệ. Không tự choáng. Hết kiệt sức khi có lại Stamina, vẫn kiểm tra đủ chi phí.
- **Stagger** khi đòn địch hợp lệ ngoài chặn làm cạn Stamina. Ngắt hành động có thể ngắt, khóa di chuyển, tấn công, né và chặn.
- **Guard Break** khi đang chặn thường và chi phí làm cạn Stamina. Hủy thế thủ ngay, áp cùng khóa lâu hơn. Giữ HP lọt qua như trên.
- Đã Exhausted ở 0, trúng đòn trực tiếp thù địch hợp lệ có C dương sẽ Stagger, trừ khi đang miễn hoặc đã bị khóa. Ưu tiên Stagger nếu đã Exhausted trước đòn. Quy tắc Guard Break dành cho trạng thái đang chặn thường. Poison, Burn và Ignite theo thời gian không tự kích hoạt Stagger.

| Rank | Stagger | Guard Break |
|---|---:|---:|
| Normal | 1.2s | 1.8s |
| Veteran | 1.1s | 1.65s |
| Elite | 1.0s | 1.5s |
| Champion | 0.9s | 1.35s |
| Mini Boss | 0.8s | 1.2s |
| Boss | 0.6s | 1.0s |

Trong hai trạng thái mất khả năng hành động, dừng hồi tự nhiên. Đòn tiếp theo vẫn có thể gây HP nhưng không cộng dồn, đổi loại hay đặt lại thời gian khóa. Khi hết khóa và còn sống, hồi 30% tối đa (thay bằng mức của [EM09](enemy-rank.md) nếu có), miễn hao Stamina do trúng đòn trong [thời điểm hồi, thời điểm hồi + 1,5 giây). HP và phí hành động vẫn áp dụng. Hồi tự nhiên theo loài khi ngoài khóa và đã qua ít nhất 1 giây từ lần tiêu hoặc mất Stamina gần nhất. Chỉ tính phần thời gian đủ điều kiện, không hồi bù lúc bị khóa. Nếu chết, hủy hồi và miễn nhiễm, kể cả khi chết đúng lúc hết khóa.

Áp [mức quá tải của địch](enemy-equipment-generation.md) cho hồi Stamina và phí né, giữ nguyên hao theo đòn.
