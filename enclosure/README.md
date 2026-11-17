# Enclosure (second design, clip-together)

Two-part case for the 74 x 62 mm board. Parametric CadQuery source: `enclosure.py`. Run `pip install cadquery`, then `python enclosure.py` to rebuild `stl/` and `step/` and run the fit check. Size: 78.7 x 66.7 x 23.9 mm, plus a 10 mm mounting ear on each side of the tray.

| Part | File to print | Orientation | Supports |
|---|---|---|---|
| Tray | `stl/tray.stl` | floor down | none |
| Lid | `stl/lid_print.stl` | roof down (already flipped) | none |
| Board fit model | `stl/board_dummy.stl` | bottom down | none |
| Lid colour inlay | `stl/lid_print_inlay.stl` | as supplied, 0.4 mm thick | none |
| Tray without labels | `stl/tray_no_labels.stl` | floor down | none |
| Tray labels only | `stl/tray_labels.stl` | as supplied | none |

`stl/lid_assembled.stl` and `step/` have the parts in assembled orientation.

## How it works
- **Tray:** floor, four walls and four posts. A pin on each post goes through a board mounting hole and locates the board. The tray stays on the speaker, with the ears screwed to the speaker back. Outer edges are rounded (1.2 mm at the bottom, 1.0 mm at the top) and the ears have 3.5 mm corner radii.
- **Lid:** a flat plate that drops into the tray and sits 2.2 mm below the rim. Six spring arms (12 mm long) are cut into its edge. The one on the front edge is mirrored so its window sits between the SPEAKER and POWER IN text. Each arm has a barb that snaps into a window in the tray wall. The four posts under the plate press the board onto the tray posts.
- **To remove the lid:** pull up firmly, or push the barbs in through the wall windows with a small screwdriver.
- **RST and BOOT:** each is a thin tongue (1.0 mm) cut into the lid, with a plunger underneath that presses the switch when you push the tongue. The free end has a 2.0 mm corner radius (`TONGUE_R`; 2.75 would be a full round). Plunger to switch gap is 0.4 mm.
- **WAGO terminals:** each has a wire window in the front wall and a roof window over each push button. The buttons end flush with the rim.
- **USB-C:** a 13 x 7 mm window in the left wall.
- **LEDs:** a bored block under the lid over each LED.
- **Vents:** three slots over the amplifier.
- **Labels, raised 0.5 mm on the tray walls:** SPEAKER and POWER IN above the wire windows, + and - signs below each window (left pole +, right pole -), and USB above the USB-C window.
- **Labels, engraved 0.4 mm in the lid top:** RST and BOOT names with an arrow pointing at each tongue (beside the tongue root), and + and - above each WAGO push-button window.
- **Icons, raised 0.5 mm on the left wall:** a lightning bolt (power) and a WiFi symbol side by side at the height of the lid plate (Z about 19.5), centred on the two LEDs. Seen from outside the wall power is on the left and WiFi on the right, the same order as the LEDs. They are 1 to 1.6 mm off each LED's exact Y because the LEDs are only 2.5 mm apart. Move them with `WALL_ICON_POWER` and `WALL_ICON_WIFI` (Y centre, Z centre) and scale with `BOLT_SCALE` and `WIFI_RINGS`.
- **Pillars under the base:** two small pillars sit under the centre of each WAGO terminal (not four). They hold the board up so pressing a WAGO button doesn't flex it.

## Print notes
- PETG on the X1C, 0.2 mm layers, 4 walls. PLA is too brittle for the snap arms.
- The spring arms and tongues lie in the plate plane, so they flex along the layer lines, which is the strong direction.
- Clearances: board to wall 0.35 mm (`CLEAR`), lid plate to wall 0.15 mm (`PLATE_GAP`). If the lid is tight, raise `PLATE_GAP`. If it is loose or rattles, lower `SNAP_WIN_TOP` for a firmer hold.
- Print `board_dummy.stl` first to check the board fits the tray: PCB slab plus the parts as boxes (WAGO terminals use the real STEP model). The pins under the board are left out. If it fits, the real board does.

## Fit check
`enclosure.py` tests every component's bounding box (`keepout.json`, taken from the board model) and the WAGO terminals against both parts, and checks tray against lid. It reports "clear".

## Two-colour lettering in Bambu Studio
The lettering is a separate part, so you don't need the paint tool.

**Lid (colour changes in the first 0.4 mm only, so almost no purge):**
1. File > Import and select `stl/lid_print.stl` and `stl/lid_print_inlay.stl` together.
2. When Bambu Studio asks whether to load them as one object with multiple parts, say yes. Don't move either part, they already line up.
3. In the object list, click the `lid_print_inlay` part and set its filament to the lettering colour. Leave `lid_print` on the main colour.
4. Use 0.2 mm layers (the inlay is two layers thick). The lettering ends up on the first layers against the bed, so it prints on solid plastic and comes out flat and sharp.

**Tray (raised text on the walls):** import `stl/tray_no_labels.stl` and `stl/tray_labels.stl` the same way and give `tray_labels` the second filament. The text sits at three heights on the walls (about 3 to 6 mm, 14 to 18 mm and 19 to 22 mm), so the printer changes filament mid-print and builds a prime tower. If that is too much waste, print `stl/tray.stl` in one colour. You can also load `tray.stl` and use the Color Painting tool (bucket fill) on the front faces of the letters. I haven't tried that route.

The menu wording may differ between Bambu Studio versions. The parts are split exactly along the label edges, so they don't overlap.

## Not done yet
- Stepped roof (about 7 mm lower over most of the board, needs supports).
- Strain relief for the wires, a wall-mount design for the speaker beyond the two ears.
- 
