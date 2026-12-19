# Armor review

Open playback.html in Chrome or use /tools/armor.html on the Vite development server. Both use the real Pixi equipment renderer. The offline build embeds the textures, requires WebGL and does not read or write saves. The game loads wearable sheets per collection on demand. The review page loads all collections for instant switching.

Choose a collection first, then replace any slot or set it to None. Auto chooses a representative weapon for each attack. Use compatible action and weapon combinations for gameplay comparisons. During action sets the lower-body gait for attacks and guards. In playback, overlapping gait frames advance one step per attack frame. Gameplay keeps its own independent movement and combat clocks. Travel changes cloth direction. Facing mirrors the scene. Arrow buttons pause and step.

The material strip starts bare, then Iron, Steel, Platinum, Mithril, Orichalcum and Adamantite. Full sets follow IDs 1–5. Partial sets follow IDs 11–15. The mixed sheet combines different owners from the same runtime items. Motion rows show run, roll, airborne, bow, sword, staff, guard and throwing.

Rebuild with node tools/export-armor.mjs and inspect with node tools/check-armor.mjs using Chrome and playwright-core. Run node --test tests/*.test.mjs and npm run build separately. The frame sweep checks finite sprite transforms and valid textures for 16 collections, 204 source frames, two direction/aim configurations and four movement inputs. Repeated inputs for single-track poses do not imply unique frames. Perfect block and resonance effects remain gameplay events. The death mask and respawn are handled by the scene rather than standalone rig clips.
