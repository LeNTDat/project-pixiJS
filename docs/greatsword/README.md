# Great Sword playback

The GIFs use the Pixi equipment renderer. Idle shows the unarmored character, walk uses Iron, run uses Crimson Oath, jump uses Iron Bastion and roll uses Dragon’s Wrath. The jump preview offsets the character vertically to illustrate the poses. Use gameplay to evaluate jump physics.

[Right-facing Dragon’s Wrath combo](right.gif) and [left-facing mixed armor combo](left.gif) show the full attack. Default timing is 1300 ms. The slash is active from 370 to 550 ms and the thrust from 730 to 880 ms before speed modifiers. Gameplay Settings controls the phase durations.

The independent Pixel_art_agent project holds scripts/greatsword.cjs and the editable Aseprite sources. Pass the game’s src/assets directory to that script to refresh the runtime textures and rig together.

## Production browser controls

During gameplay the production client requests suppression of F12, Ctrl+Shift+I/J/C, Ctrl+U and the native context menu. Game right-click interactions remain available. Browsers can reserve shortcuts and users can inspect downloaded code. These controls are deterrents only and provide no security boundary. Keep secrets out of client code. Production builds omit developer tools and source maps.

