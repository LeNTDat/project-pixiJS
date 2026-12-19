# Standard equipment audit

The initial column applies to each of the six materials. C means COMPLETE, S means SHARED SPRITE and M means MISSING. No Set artwork is included. Fist is NOT APPLICABLE. Accessory icons are generic. None of the 18 material-specific accessory variants is counted complete.

| Equipment | Initial | Iron | Steel | Platinum | Mithril | Orichalcum | Adamantite |
|---|---|---|---|---|---|---|---|
| melee_1h | S | C | C | C | C | C | C |
| hammer | S | C | C | C | C | C | C |
| mace | S | C | C | C | C | C | C |
| axe | S | C | C | C | C | C | C |
| dagger | S | C | C | C | C | C | C |
| cestus | S | C | C | C | C | C | C |
| melee_2h | C | C | C | C | C | C | C |
| great_hammer | S | C | C | C | C | C | C |
| great_axe | S | C | C | C | C | C | C |
| spear | S | C | C | C | C | C | C |
| polearm | S | C | C | C | C | C | C |
| dual_dagger | M | C | C | C | C | C | C |
| bow | S | C | C | C | C | C | C |
| crossbow | S | C | C | C | C | C | C |
| shuriken | S | C | C | C | C | C | C |
| wand | S | C | C | C | C | C | C |
| staff_1h | S | C | C | C | C | C | C |
| staff | S | C | C | C | C | C | C |
| shield | S | C | C | C | C | C | C |
| big_shield | S | C | C | C | C | C | C |
| orb | S | C | C | C | C | C | C |
| spellbook | S | C | C | C | C | C | C |
| arrow_quiver | S | C | C | C | C | C | C |
| bolt_quiver | S | C | C | C | C | C | C |
| Head | C | C | C | C | C | C | C |
| Chest | C | C | C | C | C | C | C |
| Hands | C | C | C | C | C | C | C |
| Legs | C | C | C | C | C | C | C |
| Feet | C | C | C | C | C | C | C |
| Ring | S | S | S | S | S | S | S |
| Necklace | S | S | S | S | S | S | S |
| Seal | S | S | S | S | S | S | S |

## Evidence and scope

The catalog creates 32 ordinary definitions at each of the 12 permitted material and grade pairs. The six columns reuse gameplay statistics, grade and rarity logic. Native artwork uses material only. Ground drops use the corresponding icon. The two dagger blades are the same matching blade attached at separate hands, with one paired inventory icon and one equipment instance.

Six Great Swords retain the previously approved rig. The other 23 rows have six-frame editable sources in the art project, 32 px icons and cropped texture strips with grip, pivot and tip in the game. Bowstring follows the draw hand. Loaded shot origins use the existing ballistic rig. Armor remains unchanged. No new accessory artwork.

| Preview | Native | Enlarged |
|---|---|---|
| Catalog | [1×](catalog.png) | [3×](catalog-3x.png) |
| Equipped | [1×](equipped.png) | [3×](equipped-3x.png) |
| Ground | [1×](ground.png) | [3×](ground-3x.png) |
| Audit | [1×](audit.png) | [3×](audit-3x.png) |
| Iron | [1×](iron.png) | [3×](iron-3x.png) |
| Steel | [1×](steel.png) | [3×](steel-3x.png) |
| Platinum | [1×](platinum.png) | [3×](platinum-3x.png) |
| Mithril | [1×](mithril.png) | [3×](mithril-3x.png) |
| Orichalcum | [1×](orichalcum.png) | [3×](orichalcum-3x.png) |
| Adamantite | [1×](adamantite.png) | [3×](adamantite-3x.png) |
| After | [1×](after-native.gif) | [3×](after.gif) |
| Force | [1×](force-native.gif) | [3×](force.gif) |
| Dagger | [1×](dagger-native.gif) | [3×](dagger.gif) |
| Dual | [1×](dual-native.gif) | [3×](dual.gif) |
| Paired | [1×](paired-native.gif) | [3×](paired.gif) |

[Thrust before](before.gif) and [side by side](torso-3x.png). The GIFs show the equipment renderer in local coordinates. Gameplay applies horizontal lunge displacement and collision limits. Ground sheet presents the item icons at ground level without HUD labels or bobbing.

Run node --test tests/standard.test.mjs for registration, grades, target distances, slot transactions and hit windows. Run node tools/check-standard.mjs with Chrome and the existing Playwright setup to rebuild the contact sheets. The pose sweep checks texture and transform validity. A second pass checks empty horizontal rows through the unarmored torso. These checks do not prove absence of every possible overlap.
