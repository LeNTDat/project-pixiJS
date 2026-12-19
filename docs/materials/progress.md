# Combat and materials
1. Fixed the rigid cut across the waist. Captured before.gif and after.gif from bare thrust. Initial runtime assets 1,522,212 bytes. Pending batches 2–10.
2. Cestus 23 → Sword 42. Force shares the punch sweep and rotation. Fist unchanged. Range regression pending.
3. Dedicated 3/4 strike rigs, paired slot and LT15/16 enabled. Corrected two stale exclusion assertions. Pending browser tests.
4. Before artwork pass, six complete Great Swords. 22 legacy shared weapon/off-hand designs including quivers, no paired design. All 30 armor cells have material artwork. Three generic accessory icons shared over 18 cells. Pending 138 weapon/off-hand cells. No blocker.
5. Six one-handed rows exported (36).
6. Four heavy rows and paired knives (30), preserved six Great Swords.
7. Three ranged rows (18).
8. Three magic rows (18).
9. Six off-hand rows (36). Atlas packed from saved cells. Integration and verification pending.
10. Runtime integration complete. 144/144 rows by material, 30/30 armor cells and 18 shared accessory cells. No pending weapons or blockers. See [coverage](coverage.md).
Chrome validated one spend of 5 and one point of wear for each of Cestus, Dagger and Dual Dagger. Hit windows were 3, 3 and 4. Pose transform checks covered 10,048 combinations, plus 828 unarmored frame rasters for empty torso rows. 164 automated tests passed. TypeScript and production build passed with the existing chunk size warning.
Final src/assets size 1,718,727 bytes (+196,515). This is on-disk asset size, not network or GPU usage. The material strips load by equipped category. No changes to the normal player inventory. No commit or deployment.
