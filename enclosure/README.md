# Enclosure (first design)

Two-part case for the 74 x 62 mm board. Parametric CadQuery source: `enclosure.py`. Run `pip install cadquery`, then `python enclosure.py` to rebuild `stl/` and `step/` and run the fit check.

| Part | File to print | Orientation | Supports |
|---|---|---|---|
| Tray | `stl/tray.stl` | plate down | none |
| Lid | `stl/lid_print.stl` | roof down (already flipped) | none |

`stl/lid_assembled.stl` and `step/` have the parts in assembled orientation.

Outside size is 78.7 x 66.7 x 21.7 mm, plus a 10 mm mounting ear on each side of the tray (set `EARS = False` to remove them).

## What it does
- The board sits on four tray posts. Four M3 flat-head screws go through the lid, the board holes and into the tray posts, which clamps the board. Use M3 x 12 mm. The tray holes are 2.6 mm for the screw to cut its own thread. For heat-set inserts set `PILOT_D = 4.0`.
- Two pillars under the WAGO terminals stop the board flexing when you press the release buttons.
- **WAGO terminals:** each has a 12.6 mm wide window in the front wall for the wires, and the roof has a window around each push button. The buttons stand about 2 mm proud of the roof.
- **USB-C:** a 13 x 7 mm window in the left wall, big enough for a plug with an overmould.
- **LEDs:** a bored block in the roof over each LED, so the light stays in a small hole.
- **RST and BOOT:** 2.4 mm pin holes with guide tubes, for a paperclip.
- **Vents:** three slots in the roof above the amplifier.

## Fit check
`enclosure.py` tests every component's bounding box (`keepout.json`, taken from the board model) and the WAGO terminals against both parts. It reports "clear" at the moment. The boxes are conservative, and a real print may still need tuning.

## Print notes
- Material: PETG or ASA on the X1C, 0.2 mm layers, 3 walls, 20 % infill. Resin on the Saturn 16K is too brittle for the screw posts.
- Clearance between the board edge and the wall is `CLEAR = 0.35` mm. If the board is tight in the print, raise it to 0.5.
- The tray is a flat plate and the lid sits on top of it. There is no lip, so the four screws do the aligning.

## Not done yet
- Stepped roof. The roof is flat at the height of the bulk capacitors (10 mm). A stepped roof would be about 7 mm lower over most of the board but needs supports when printing.
- Cable strain relief, a gasket or a wall-mount design for the speaker (the ears are placeholders).
