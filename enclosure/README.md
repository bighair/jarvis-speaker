# Enclosure (fourth design: shallow tray, deep cover)

Two-part case for the 74 x 62 mm board. Parametric CadQuery source: `enclosure.py`. Size: 79.5 x 67.5 x 21.7 mm, plus a 10 mm mounting ear on each side of the tray.

Rebuild `stl/` and `step/` and run the fit check:

```
uv run --python 3.12 --with cadquery --with shapely python enclosure.py
```

(or `pip install cadquery shapely` and `python enclosure.py`). It should print `fit check: clear`.

| Part | File to print | Orientation | Supports |
|---|---|---|---|
| Tray | `stl/tray.stl` | floor down | none |
| Cover | `stl/cover_print.stl` | top face down (already flipped) | none |
| Cover lettering inlay (optional) | `stl/cover_print_inlay.stl` | as supplied, 0.6 mm thick | none |
| USB-C blanking plug | `stl/usb_blank.stl` | face down (already placed) | none |
| USB-C blanking plug, 3 sizes (print this first) | `stl/usb_blank_test.stl` | face down, one plate | none |
| Board fit model | `stl/board_dummy.stl` | bottom down | none |

`stl/cover_assembled.stl` and `step/` have the cover in assembled orientation. Renders are in `previews/`. Regenerate them after a change with `uv run --python 3.12 --with cadquery --with shapely --with matplotlib python previews.py`.

## Viewing the model in 3D
`enclosure.py --show` sends the tray, the board dummy, the cover (lifted 30 mm, so you can see inside) and the USB blanking plug to OCP CAD Viewer. You can rotate, zoom, section, measure and hide parts in it.

1. Start the viewer in one terminal and leave it running:
   ```
   uv run --python 3.12 --with cadquery --with shapely --with ocp_viewer python -m ocp_viewer
   ```
2. Open http://127.0.0.1:3939/viewer in a browser. Do this before step 3: the viewer only shows models sent while the page is open, and otherwise shows just the OCP logo.
3. In a second terminal, from `enclosure/`:
   ```
   uv run --python 3.12 --with cadquery --with shapely --with ocp_viewer python enclosure.py --no-check --show
   ```
   Run it again after each change to `enclosure.py` and the browser view updates.

The OCP CAD Viewer editor extension (`bernhard-42.ocp-cad-viewer`) also works and shows the model in an editor tab. For a quick look without any of this, open a `step/` file in Bambu Studio or any STEP viewer.

## How it works
- **Tray:** a 2.4 mm plate the same outline as the cover, with four posts, the mounting ears and the snap tabs. A 2.7 mm pin on each post goes through a board mounting hole and locates the board. The tray stays on the speaker, screwed down through the ears. The bottom outer edge has a 1.2 mm radius.
- **Cover:** a 2.4 mm roof and four 2.4 mm walls that drop over the board and stand on the tray plate. The top outer edge has a 4.0 mm radius (`FILLET_TOP`), so the flat top is 4 mm narrower each side. The curve cuts into the 2.4 mm roof and wall: the thinnest point is the inside corner under it, 1.7 mm (measured on the model, in 3D at the vertical corners too). Past about 5 mm that drops under 1.3 mm, which is three lines of a 0.4 mm nozzle. Both sides of the joint have a 0.5 mm chamfer, so the seam shows as a neat V line. A 1.6 mm lip round the inside of the walls sits 0.1 mm above the board and holds its edge down onto the tray posts. The lip overlaps the board by about 1.25 mm and has gaps round the parts near the board edge (WAGO terminals, USB-C, the ESP32 antenna end, D_TVS and a bulk capacitor). Its top slopes at 45 degrees into the wall so it prints without supports.
- **Snaps:** six tabs on the tray (two on the back, two on the front, one on each end) stand just inside the cover walls. Each tab is 8 mm wide and 1.0 mm thick, and rises from a pocket in the tray plate so it has 5.2 mm of spring. Its barb clicks into a blind recess in the inside of the cover wall, so nothing shows outside. The barb has a long lead-in ramp and a 40° retaining face, so the cover can be pulled off with firm force.
- **To remove the cover:** put a small screwdriver in the slot in the tray under the middle of the back wall and lever up.
- **RST and BOOT:** each is a thin tongue (1.0 mm) cut into the roof, with a plunger underneath that presses the switch. Plunger to switch gap is 0.4 mm.
- **WAGO terminals:** one window per terminal in the front wall, 10.2 x 5.4 mm, just big enough to show the two wire entries. In the roof there is a window over each push button, 5.9 x 6.6 mm. The button is a narrow stem (2.1 mm wide) with a flared cap on top, 4.3 mm in X by 5.0 mm in Y, measured from the WAGO STEP model. The cover goes on from above, so the cap has to pass through the window, which leaves 0.8 mm each side. That covers printed holes coming out small and the board sitting off-centre on its pins. The cap ends up 0.55 mm above the roof, and the buttons stand about 2.2 mm above the roof in all.
- **USB-C:** a pocket in the left wall, 12.0 x 6.5 mm (`USB_PLUG`), takes the plug overmould. It is closed off at the bottom by a 0.45 mm plate with a 9.4 x 3.8 mm opening. The plug ends up about 0.6 mm short of fully home, which should still mate. If it doesn't, thin the plate (`USB_PLATE_BACK`, `USB_POCKET_BOTTOM`). The plate only covers the part of the pocket above the board, because below that it would have to sit in front of the board edge and stop the plug about 1.2 mm short. The board edge shows through the lower part of the empty pocket, so there is a blanking plug for it.
- **USB-C blanking plug:** a push-in plug, printed in the cover colour, that fills the pocket flush with the wall when the port isn't in use. It is 0.3 mm smaller than the pocket on every side (11.4 x 5.9 mm), with crush ribs 0.6 mm wide and 0.3 mm high on all four faces, so the ribs just reach the pocket size. A printed pocket comes out about 0.1 to 0.15 mm small each side, so the ribs squeeze about 0.1 mm. Pull it out with a fingernail in the notch at the top of its face. The first version (0.1 mm clearance and 0.2 mm ribs) would not go into the printed pocket at all. `stl/usb_blank_test.stl` prints the plug at 0.2, 0.3 and 0.4 mm clearance on one plate, marked with 1, 2 and 3 dimples on the back, so you can pick the one that pushes in with firm thumb pressure and holds. Tell me which, and I'll set `BLANK_CLEAR` to match.
- **LEDs:** the two status LEDs show through two round 1.6 mm windows in the left wall (the USB side), 0.9 mm apart, power above WiFi as on the board. Behind them, a light block stands out from the inside of the wall, 0.1 mm above the board. Its top slopes at 45 degrees up into the wall, so it prints without supports and doesn't need to reach the roof. Inside it is a closed channel per LED that runs from over the LED to its window. Each channel has a 45 degree reflector face over its LED that turns the upward light towards the wall. The 0.9 mm divider between the channels keeps the green and blue apart. `previews/led_section.png` shows a plan and a side section. **Vents:** three slots over the amplifier.
- **Pillars:** two small pillars on the tray sit under the centre of each WAGO terminal, so pressing a WAGO button doesn't flex the board.
- **Lettering, all on the cover top, engraved 0.6 mm:** `+` and `-` above each pair of WAGO buttons (left pole +), `SPK` and `24V` to the right of their windows, and `RST` and `BOOT` with an arrow at each tongue. The USB-C pocket has no label. The letters are drawn as single-line strokes (tscircuit's alphabet from `lib/glyphs.ts`) thickened to exactly 1.0 mm, with the capital centre lines 3.8 mm apart (the printed letter is 4.8 mm tall) and 1.0 mm between letters. The earlier text came from a bold font whose strokes were about 0.7 mm and whose counters (the holes in B, O, R, 4) were under 1 mm, which a 0.4 mm nozzle blurs together. The fit check also confirms the lettering stays on the flat top and at least 0.8 mm from every opening. There are no power or WiFi icons in this version.

## Print notes
- PETG on the X1C with a **0.4 mm nozzle at 0.2 mm layers**. The 0.6 mm engraving is 3 layers and the 1.0 mm tongues are 5 layers. 4 walls. PLA is too brittle for the snap tabs.
- **Two colours:** the lettering is all on the cover's top face, which lies on the bed. Filament only changes in the first 3 layers, so the purge is small. In Bambu Studio, import `stl/cover_print.stl` and `stl/cover_print_inlay.stl` together, say yes to loading them as one object with multiple parts, and set the `cover_print_inlay` part to the lettering colour. Don't move either part. In one colour, print `cover_print.stl` alone and the lettering shows as recesses.
- **If the lettering still looks smudged:** make the printed strokes bigger or cleaner before changing the model. Print the two-colour version with the inlay as a separate part, so each letter is its own colour region and not a bridged pocket. Slow the first 3 layers down. If that isn't enough, `TEXT_STROKE` (1.2 mm is three 0.4 mm lines), `TEXT_CAP` and `TEXT_GAP` are at the top of `enclosure.py`. Tell me what the smudge looks like (letters merging, colour bleeding across, or soft edges) and I can target it.
- **Fit of printed holes and pins:** FDM prints holes about 0.2 to 0.3 mm small and pins slightly fat. The pins are 2.7 mm and the dummy's holes are drawn 0.3 mm bigger (`DUMMY_HOLE_COMP`). Measure the printed pin and hole with calipers before tuning further.
- **Snap tuning:** too loose, raise `BARB` (and `RECESS_DEPTH` with it). Too hard to fit, lower `BARB` or thin `SNAP_T`. Cover tight on the tray, raise `SNAP_GAP` or `CLEAR`.
- Print `board_dummy.stl` first to check the board fits: PCB slab plus the parts as boxes (WAGO terminals use the real STEP model).
- Bridges: the wire windows (10.2 mm) and the USB pocket (12 mm) print as bridges, which the X1C handles. The snap recesses are 0.8 mm overhangs.

## Fit check
`enclosure.py` tests every component's bounding box (`keepout.json`, taken from the board model) and the WAGO terminals against both parts, and checks tray against cover. It also checks that the wire entries, the button caps and the USB plug path stay open, that the USB blanking plug (without its crush ribs) clears the cover, board and parts, and that the lettering stays clear of the edges and openings. It also sweeps each WAGO button cap down through its roof window with the board off-centre by 0.5 mm in X and Y, which is how the cover really goes on. The old check used a plain 4.3 x 4.0 mm box for the button, which is why it passed a window that was too tight.

## Not done yet
- Untested: the snap strength, tongue stiffness, USB plate, blanking plug fit and clearances of this design, and how bright the LEDs look through the side windows. The chamber walls stop 0.1 mm above the board, so a little light may cross between the chambers.
- Strain relief for the wires, a wall-mount design for the speaker beyond the two ears.
- Power and WiFi LED icons (left out for now).
