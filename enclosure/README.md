# Enclosure (second design, clip-together)

Two-part case for the 74 x 62 mm board. Parametric CadQuery source: `enclosure.py`. Run `pip install cadquery`, then `python enclosure.py` to rebuild `stl/` and `step/` and run the fit check. Size: 78.7 x 66.7 x 23.9 mm, plus a 10 mm mounting ear on each side of the tray.

| Part | File to print | Orientation | Supports |
|---|---|---|---|
| Tray | `stl/tray.stl` | floor down | none |
| Lid | `stl/lid_print.stl` | roof down (already flipped) | none |
| Board fit model | `stl/board_dummy.stl` | bottom down | none |

`stl/lid_assembled.stl` and `step/` have the parts in assembled orientation.

## How it works
- **Tray:** floor, four walls and four posts. A pin on each post goes through a board mounting hole and locates the board. The tray stays on the speaker, with the ears screwed to the speaker back. Outer edges are rounded (1.2 mm at the bottom, 1.0 mm at the top) and the ears have 3.5 mm corner radii.
- **Lid:** a flat plate that drops into the tray and sits 2.2 mm below the rim. Six spring arms are cut into its edge. Each arm has a barb that snaps into a window in the tray wall. The four posts under the plate press the board onto the tray posts.
- **To remove the lid:** pull up firmly, or push the barbs in through the wall windows with a small screwdriver.
- **RST and BOOT:** each is a thin tongue (1.0 mm) cut into the lid, with a plunger underneath that presses the switch when you push the tongue. The free end has a 2.0 mm corner radius (`TONGUE_R`; 2.75 would be a full round). Plunger to switch gap is 0.4 mm.
- **WAGO terminals:** each has a wire window in the front wall and a roof window over each push button. The buttons end flush with the rim.
- **USB-C:** a 13 x 7 mm window in the left wall.
- **LEDs:** a bored block under the lid over each LED.
- **Vents:** three slots over the amplifier.
- **Labels, raised 0.5 mm on the tray walls:** SPEAKER and POWER IN above the wire windows, + and - signs below each window (left pole +, right pole -), and USB above the USB-C window.
- **Labels, engraved 0.4 mm in the lid top:** + and - above each WAGO push-button window, and PWR and WIFI beside the two LED holes. The LED text is about 2 mm tall with strokes near 0.4 mm, so it is at the limit of a 0.4 mm nozzle. If it prints badly, raise `LED_LABEL_SIZE` and move the two lines further apart, or drop them.
- **Pillars under the base:** two small pillars sit under the centre of each WAGO terminal (not four). They hold the board up so pressing a WAGO button doesn't flex it.

## Print notes
- PETG on the X1C, 0.2 mm layers, 4 walls. PLA is too brittle for the snap arms.
- The spring arms and tongues lie in the plate plane, so they flex along the layer lines, which is the strong direction.
- Clearances: board to wall 0.35 mm (`CLEAR`), lid plate to wall 0.15 mm (`PLATE_GAP`). If the lid is tight, raise `PLATE_GAP`. If it is loose or rattles, lower `SNAP_WIN_TOP` for a firmer hold.
- Print `board_dummy.stl` first to check the board fits the tray: PCB slab plus the parts as boxes (WAGO terminals use the real STEP model). The pins under the board are left out. If it fits, the real board does.

## Fit check
`enclosure.py` tests every component's bounding box (`keepout.json`, taken from the board model) and the WAGO terminals against both parts, and checks tray against lid. It reports "clear".

## Not done yet
- Stepped roof (about 7 mm lower over most of the board, needs supports).
- Strain relief for the wires, a wall-mount design for the speaker beyond the two ears.
- Labels for RST and BOOT.
