# Enemy asset audit

Scope covers the local main checkouts Pixel_art_agent (20eb923) and pixi-project (4abeba5, remote project-pixiJS). Findings do not establish what exists in unpublished work, other machines or unqueried remote revisions. No production files changed.

## Availability

Checked art assets, previews, compiler script names, game assets, public exports, animation manifests and matching runtime references. No active enemy asset directory or matching enemy registration surfaced. Slime and Orc progression identifiers and Dragon equipment names are not sprite registrations. No additional confirmed enemy or named Human Warrior export was found.

| Family | Editable Aseprite | Compiler | Base | Idle / walk / run found | Expected | Sheet | Metadata / ground | Runtime / previews |
|---|---|---|---|---|---|---|---|---|
| Goblin | — | — | — | 0 / 0 / 0 | 6 / 8 / 8 | — | — | — |
| Orc | — | — | — | 0 / 0 / 0 | 6 / 8 / 8 | — | — | — |
| Slime, each | — | — | — | 0 / 0 / 0 | 6 / 6 / 8 | — | — | — |
| Dragon | — | — | — | 0 / 0 / 0 | 8 / 12 / 12 | — | — | — |

A dash means not located. No Green, Blue, Red, Yellow, Purple, Cyan, Pink, Black, White or Orange Slime exports were found. All expected idle, walk and run indices are unlocated. No attack, hit reaction, death, jump, flying or special clips were found for these enemies. Durations, loops, repeated frames and source completeness are unknown. Missing-asset PNGs are availability notices only.

## Scale

The canonical Player uses src/assets/characters/base/idle/frame_001.png, a 100 × 100 canvas. Nontransparent pixels span x 35–67 and y 6–94 inclusive, giving 33 × 89 pixels. Ground is the exclusive edge y 95 at anchor (50,95), as specified by animations.json and characterSize.ts. The four idle exports match the art project byte for byte. Idle frames 2 and 4 repeat, and each frame lasts 250 ms. The canonical frame sets the baseline, independent of breathing.

| Character | Target | Target height in px | Actual | Deviation |
|---|---:|---:|---:|---:|
| Player | 100% | 89 | 100% | 0 pp |
| Goblin | 70% | 62.3 | — | — |
| Orc | 125% | 111.25 | — | — |
| Slime | 40% | 35.6 | — | — |
| Dragon | 250% | 222.5 | — | — |

## Legacy quarantine

The small armored sword-and-shield figure in Solider and related folders has no verified Human Warrior identity. Excluded from active comparison. All 69 PNGs have 100 × 100 canvases. No reliable ground anchors, animation timings, loops, compiler, source project, sheets or runtime mapping were identified for these files. The gallery reads file order. The separate legacy GIFs use illustrative repeating 100 ms frames. Left preview mirrors source pixels. Native contact sheets trim empty margins uniformly.

| Export | Files | Unique decoded frames | Notes |
|---|---:|---:|---|
| Solider | 44 | 38 | 001–058 excluding 007–009, 018, 026–027, 034–036 and 050–054. Frame 025 is transparent. Identical groups 1/2/19/28, 3/4, 5/6, 46/49. |
| atk_1_solider | 6 | 6 | Sword sweep |
| atk_2_solider ZIP | 6 | 6 | Same pixels as Attack 1, in the same order |
| atk_3_solider ZIP | 9 | 9 | Different forward strike |
| solider_hurt | 4 | 3 | Frames 1 and 4 match |

The compact helmet and shield silhouette, dark outlines and bright slash effects differ from the larger rounded Player. Effects obscure weapon detail in some frames. The attack and hurt exports have a consistent bottom edge at y 60 including shadow. The mixed folder visibly switches poses and drops out at 025. It should not be judged as one authored loop. No claim about foot sliding or loop continuity is supported without state boundaries and motion data.

## Review priorities

1. Locate the intended source revision and matching runtime export manifest before changing artwork. Confirm the legacy soldier identity and whether the duplicated attacks and blank frame are intentional.
2. Check enemy silhouettes, density, outlines, lighting, body connections, transparency, size and baseline on real exports. Goblin ears and dagger, Orc anatomy and axe, Slime volume and colors, and Dragon neck, wing, tail and leg motion remain unassessable.
3. Check contact timing, jitter, sliding and loop seams at native scale once authored clips and timings are available. No visual fixes proposed from absent pixels.

The inventory records file hashes, decoded pixel hashes, bounds, durations and loop settings where available. Player GIFs are existing reference previews. JSON timing takes precedence over GIF rounding.
