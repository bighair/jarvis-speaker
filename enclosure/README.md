# Enclosure (third design, clip-together, flush lid)

Two-part case for the 74 x 62 mm board. Parametric CadQuery source: `enclosure.py`. Run `pip install cadquery`, then `python enclosure.py` to rebuild `stl/` and `step/` and run the fit check. Size: 79.5 x 67.5 x 22.5 mm, plus a 10 mm mounting ear on each side of the tray.

| Part | File to print | Orientation | Supports |
|---|---|---|---|
| Tray | `stl/tray.stl` | floor down (lettering is recessed 0.8 mm) | none |
| Lid | `stl/lid_print.stl` | roof down (already flipped) | none |
| Board fit model | `stl/board_dummy.stl` | bottom down | none |
| Lid colour inlay | `stl/lid_print_inlay.stl` | as supplied, 0.4 mm thick | none |
| Tray lettering inlay | `stl/tray_inlay.stl` | as supplied, flush with the wall | none |

`stl/lid_assembled.stl` and `step/` have the parts in assembled orientation.

## How it works
- **Tray:** floor, four walls (2.4 mm) and four posts. A 2.7 mm pin on each post goes through a board mounting hole and locates the board. The tray stays on the speaker, with the ears screwed to the speaker back. The top outer edge has a 1.7 mm radius, the bottom 1.2 mm, and the ears have 3.5 mm corner radii.
- **Lid:** a 3.2 mm plate that drops into the tray and finishes flush with the top of the walls, with a 0.25 mm gap all round. Six spring arms (12 mm) are cut into its edge. Each arm has a barb that snaps into a window in the tray wall. The front arm is mirrored so its window sits between the SPEAKER and POWER IN lettering. Posts under the plate press the board onto the tray posts.
- **To remove the lid:** put a small screwdriver or a fingernail in the notch in the middle of the top edge and lift. You can also push the barbs in through the wall windows.
- **RST and BOOT:** each is a thin tongue (1.0 mm) cut into the lid, with a plunger underneath that presses the switch. The free end has a 2.0 mm corner radius (`TONGUE_R`). Plunger to switch gap is 0.4 mm.
- **WAGO terminals:** one window per terminal in the front wall, 10.2 x 5.4 mm, just big enough to show the two wire entries (4.0 x 4.2 mm each, read from the STEP model). On the lid there is a window over each push button (5.6 x 5.4 mm for 4.3 x 4.0 mm buttons, centred on the real buttons). The two windows of a terminal overlap into one slot. The buttons stand about 1.4 mm above the lid.
- **USB-C:** a pocket in the left wall, 12.0 x 6.5 mm (`USB_PLUG`), takes the plug overmould. It is closed off at the bottom by a 0.45 mm plate that has a 9.4 x 3.8 mm opening, so from outside you see the plate with just the socket opening. The overmould stops against the plate, the plug shell goes through it, and the plate sits 0.13 mm in front of the receptacle. This leaves the plug about 0.6 mm short of fully home, which should still mate. If it doesn't, thin the plate (`USB_PLATE_BACK`, `USB_POCKET_BOTTOM`).
- **LEDs:** a bored block under the lid over each LED.
- **Vents:** three slots over the amplifier.
- **Labels on the tray walls, recessed 0.8 mm:** SPEAKER and POWER IN above the wire windows, + and - signs below each window, aligned to the real wire entries (left pole +, right pole -), USB above the USB-C pocket, and a lightning bolt and WiFi symbol side by side on the left wall. All sit below the top bevel, which would otherwise cut into them.
- **Labels on the lid, engraved 0.4 mm:** RST and BOOT names with an arrow pointing at each tongue, and + and - above each WAGO push-button window.
- **Pillars under the base:** two small pillars sit under the centre of each WAGO terminal. They hold the board up so pressing a WAGO button doesn't flex it.

## Print notes
- PETG on the X1C. With the 0.2 mm nozzle use 0.1 mm layers (Bambu Studio's Standard process preset with the layer height changed from 0.08 to 0.1 mm; the first full plate, including the board dummy and the tray inlay, sliced to about 16.3 h). The 0.4 mm lid lettering and the 0.8 mm wall lettering are then whole layers. Avoid 0.12 mm, which doesn't divide 0.4 mm. 4 walls. PLA is too brittle for the snap arms.
- The spring arms and tongues lie in the plate plane, so they flex along the layer lines, which is the strong direction.
- **Fit of printed holes and pins:** FDM prints holes about 0.2 to 0.3 mm small and pins slightly fat, so the first 3.0 mm pins did not go into the 3.2 mm dummy holes. The pins are now 2.7 mm. The dummy's holes are drawn 0.3 mm bigger (`DUMMY_HOLE_COMP`) so that printed they come out near 3.2 mm. With the 0.2 mm nozzle the compensation may be a little much. Measure the printed pin and hole with calipers and tell me, and I'll adjust.
- Clearances: board to wall 0.35 mm (`CLEAR`), lid plate to wall 0.25 mm (`PLATE_GAP`). If the lid is tight, raise `PLATE_GAP`. If it is loose or rattles, lower `SNAP_WIN_TOP` for a firmer hold.
- Print `board_dummy.stl` first to check the board fits the tray: PCB slab plus the parts as boxes (WAGO terminals use the real STEP model). The pins under the board are left out.
- Bridges: the wire windows are 10.2 mm wide and print as bridges, which the X1C handles.

## Fit check
`enclosure.py` tests every component's bounding box (`keepout.json`, taken from the board model) and the WAGO terminals against both parts, and checks tray against lid. It also checks that the wire entries, the button caps and the USB plug path stay open. It reports "clear".

## Two-colour lettering in Bambu Studio
The lettering is a separate part, so you don't need the paint tool.

**Lid (colour changes in the first 0.4 mm only, so almost no purge):**
1. File > Import and select `stl/lid_print.stl` and `stl/lid_print_inlay.stl` together.
2. When Bambu Studio asks whether to load them as one object with multiple parts, say yes. Don't move either part, they already line up.
3. In the object list, click the `lid_print_inlay` part and set its filament to the lettering colour. Leave `lid_print` on the main colour.
4. Use 0.1 mm layers (the inlay is four layers thick). The lettering ends up on the first layers against the bed, so it prints on solid plastic and comes out flat and sharp.

**Tray (lettering on the walls):** import `stl/tray.stl` and `stl/tray_inlay.stl` the same way and give `tray_inlay` the second filament. The inlay is flush with the wall face and fills the recesses exactly. The lettering sits at three heights on the walls (about 3 to 6 mm, 14 to 21 mm and 16 to 20 mm), so the printer changes filament mid-print and builds a prime tower. If that is too much waste, print `stl/tray.stl` alone in one colour: the lettering shows as recesses.

The menu wording may differ between Bambu Studio versions. The parts are split exactly along the label edges, so they don't overlap.

## Not done yet
- Stepped roof (about 7 mm lower over most of the board, needs supports).
- Strain relief for the wires, a wall-mount design for the speaker beyond the two ears.
- 
