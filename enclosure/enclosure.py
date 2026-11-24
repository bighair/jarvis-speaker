"""Parametric 3D-printable enclosure for the Jarvis Speaker board (fourth design).

Two parts that snap together, no screws:
  tray   a shallow base: a flat plate with the board posts, locating pins, WAGO support pillars,
         mounting ears and six snap tabs. Screws to the speaker. Prints floor-down, no supports.
  cover  a deep cover (roof plus all four walls) that drops over the board and snaps onto the tray.
         A lip round the inside of the walls holds the board edge down. It carries every opening: WAGO wire windows and push-button windows, USB-C pocket, RST/BOOT
         tongues, LED windows in the left wall with a light pocket per LED, and vents. All lettering is engraved in its top face.
         Prints top-down, no supports.

Made for a 0.4 mm nozzle at 0.2 mm layers. The lettering is 0.6 mm deep (3 layers) and is all on the
cover's top face, which lies on the bed, so a two-colour print only changes filament in the first
3 layers.

Board coordinates (mm): origin at the board centre, +X right, +Y up when the board is viewed from
the component side, the same as index.circuit.tsx. Enclosure Z runs from the underside of the tray
(0) up.

Run:  python enclosure.py             builds ./stl and ./step, runs the fit check
      python enclosure.py --no-check  skips the fit check
      python enclosure.py --show      also sends the parts to a running OCP CAD Viewer (see README)
Needs:  pip install cadquery shapely   (and ocp_viewer for --show)
"""
import json
import os
import re
import sys

import cadquery as cq
from shapely.geometry import LineString
from shapely.ops import unary_union
from shapely import affinity

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# ----------------------------------------------------------------- parameters
BOARD_W, BOARD_H, BOARD_R, BOARD_T = 74.0, 62.0, 4.0, 1.6
HOLES = [(-33, 27), (33, 27), (-33, -27), (33, -27)]   # M3 mounting holes, 3.2 mm
HOLE_D = 3.2
DUMMY_HOLE_COMP = 0.3  # board_dummy.stl holes are drawn this much larger, because printed holes come out
                       # about 0.2 to 0.3 mm small. Printed, they should measure about 3.2 mm.

CLEAR = 0.35          # gap between the board edge and the inside of the cover wall
WALL = 2.4            # cover wall
FLOOR = 2.4           # tray plate thickness. The cover walls stand on the tray plate.
STANDOFF = 4.4        # board underside to tray top (WAGO pins stick out 3.6 mm)
ROOF_GAP = 10.9       # board top to roof underside (bulk caps are 10.05 mm tall)
ROOF_T = 2.4          # cover roof thickness

FILLET_BOTTOM = 1.2   # rounding of the tray's bottom outer edge
FILLET_TOP = 4.0      # rounding of the cover's top outer edge. The roof and wall are 2.4 mm thick, so the curve
                      # cuts into them: at 4.0 the thinnest point (the inside corner under the curve) is about
                      # 1.7 mm. Going past about 5 mm leaves under 1.3 mm there, which is three lines of a
                      # 0.4 mm nozzle. It also has to stay under the 6.75 mm corner radius.
SEAM_CHAMFER = 0.5    # chamfer on both sides of the tray/cover joint, so the seam reads as a neat V line
COVER_LEAD_IN = 0.4   # chamfer on the inside bottom edge of the cover walls, rides the cover over the barbs

POST_D = 7.6          # tray posts
PIN_D = 2.7           # locating pins through the 3.2 mm board holes. FDM pins print slightly fat and
                      # holes print slightly small, so 3.0 was too tight.
PIN_ABOVE = 0.5       # pin height above the board top
# Lip round the inside of the cover walls that holds the board edge down onto the tray posts. It steps
# round every part near the board edge (keepout.json plus the WAGO bodies) with LIP_PART_CLEAR to spare.
LIP_W = 1.6           # from the inside of the wall, so it overlaps the board edge by 1.25 mm
LIP_H = 1.6           # vertical face, then a 45 degree slope up to the wall (prints without supports)
LIP_GAP = 0.1         # lip to board top
LIP_PART_CLEAR = 0.4

# WAGO 235-402 terminals (pole centres, front face flush with the board edge)
WAGO_Y_CENTRE = -23.9
WAGO_BUTTONS = {"J_SPK": (-22.5, -17.5), "J_PWR": (10.5, 15.5)}   # button X centres
WAGO_BUTTON_Y = -24.4          # button centre along Y (buttons span Y -26.4 to -22.4)
WAGO_BTN_DX = -0.1             # the real buttons sit 0.1 mm to the left of the pole centres (STEP model)
# The push button, measured from the WAGO STEP model (heights above the board top): a narrow stem
# (2.1 in X, Y -25.3 to -22.04) from the body top at 9.1 to 13.85, then a flared cap 4.3 in X by 5.0 in Y
# (Y -26.9 to -21.9, centred on Y -24.4) from 13.85 to 15.5. The roof is 10.9 to 13.3 above the board, so in
# the finished cover the cap sits 0.55 mm above the roof, but on the way down it has to pass through the
# window. (Earlier versions assumed a plain 4.3 x 4.0 button, which is why the window was too tight in Y.)
BTN_STEM_X = 2.1
BTN_STEM_Y = (-25.3, -22.04)
BTN_CAP = (4.3, 5.0)
BTN_CAP_Z = (13.85, 15.5)
BTN_BODY_TOP = 9.1
BTN_WIN_CLEAR = 0.8            # per side round the cap: 0.15 for printed holes coming out small, 0.5 for the board
                               # sitting off-centre on its pins and the cover on its tabs, 0.15 spare
BTN_SHIFT = 0.5                # board-to-cover shift the fit check tests, in X and Y
WAGO_BUTTON_WIN = (BTN_CAP[0] + 2 * BTN_WIN_CLEAR, BTN_CAP[1] + 2 * BTN_WIN_CLEAR)   # roof window per button (X, Y)
WAGO_PILLAR_D = 2.6            # pillar under each terminal, stops the board flexing
# Wire entries, read from the STEP model: two 4.0 wide x 4.2 tall holes, centres at STEP z = 7.2 and 2.2
# (X = pole mid + 5.5 - z), 3.35 to 7.55 mm above the board. The front wall window only needs to show those.
WAGO_HOLE_Z = (7.2, 2.2)
WAGO_HOLE_W = 4.0
WAGO_HOLE_H0, WAGO_HOLE_H1 = 3.35, 7.55
WAGO_WIN_MARGIN = 0.6          # window margin round the holes

# USB-C receptacle on the left edge. Front face measured from the board model:
# Y 2.53 to 11.47 (8.94 wide), 0.05 to 3.25 mm above the board, receptacle face at X -36.55.
USB_Y, USB_Z = 7.0, 1.65       # centre Y, centre height above the board top
USB_SOCKET = (9.4, 3.8)        # opening in the inner plate: just big enough to show the socket (8.94 x 3.2)
USB_PLUG = (12.0, 6.5)         # pocket for the plug overmould (width, height). Set to your cable.
USB_POCKET_BOTTOM = -37.13     # inner face of the pocket (the plug overmould stops here)
USB_PLATE_BACK = -36.68        # back of the plate, 0.13 mm in front of the receptacle at -36.55
USB_PLATE_MARGIN = 1.2         # plate ring round the pocket
USB_POCKET_R = 1.5             # corner radius of the pocket
# Blanking plug for the USB-C pocket, printed in the cover colour. Push fit, face flush with the wall.
# Printed holes come out about 0.2 to 0.3 mm small and printed plugs about 0.05 mm fat, and the first plug
# (0.1 mm clearance and 0.2 mm ribs) did not go in at all. 0.3 mm clearance per side with 0.3 mm crush
# ribs gives roughly 0.1 mm of interference on the ribs. usb_blank_test.stl prints 0.2, 0.3 and 0.4 side by
# side so you can pick the one that pushes in firmly.
BLANK_CLEAR = 0.3              # per side, plug body to pocket
BLANK_TEST_CLEARS = (0.2, 0.3, 0.4)
BLANK_BACK_GAP = 0.1           # plug back face to the USB plate
BLANK_RIB = (0.6, 0.3)         # crush ribs (width, height), lines along the push direction
BLANK_RIB_Y = (-3.5, 0.0, 3.5) # rib positions across the top and bottom faces, from the plug centre
BLANK_RIB_Z = (-1.2, 1.2)      # rib positions up the two side faces, from the plug centre
BLANK_NOTCH = (5.0, 0.8, 1.2)  # fingernail notch in the top of the face (width, depth, height)
# LEDs and RST/BOOT buttons
LEDS = [(-33.0, -16.0), (-33.0, -18.5)]        # LED_PWR, LED_WIFI (0603, 0.6 mm tall, 2.5 mm apart)
# The LEDs show through two small round windows in the left wall (the USB side). A light block stands out
# from the inside of the wall, just above the board. Its top slopes at 45 degrees up into the wall, so
# it prints without supports (the cover prints upside down). Inside it, one closed channel per LED
# runs from over the LED to its window, with a 45 degree reflector face over the LED that turns its
# upward light towards the wall. The 0.9 mm divider between the channels keeps the colours apart.
LED_BLOCK = (-37.36, -20.4, -30.6, -14.1)       # light block X0,Y0,X1,Y1 (X0 is the wall face)
LED_CHANNEL_W = 1.6                             # channel and window width along Y
LED_CHANNEL_H = 2.2                             # channel height above the board top
LED_REFLECTOR_END = -31.6                       # +X end of each channel, 0.6 mm past the LED
LED_BLOCK_TOP = 1.0                             # block material over the channels at its inner end
LED_WINDOW_D = 1.6                              # round window in the wall
LED_WINDOW_Z = 1.15                             # window centre height above the board top
SWITCHES = [(-30.0, -4.0), (-30.0, -11.0)]      # RST, BOOT tact switch centres
SWITCH_TOP = 1.75                               # switch height above the board top
TONGUE_W = 5.5                                  # flexible button tongue width
TONGUE_FREE = 3.5                               # tongue past the plunger centre
TONGUE_REACH = 10.0                             # plunger to the root of the tongue
TONGUE_T = 1.0                                  # thin, flexing part (5 layers at 0.2 mm)
TONGUE_SLOT = 0.8                               # two nozzle widths
TONGUE_R = 2.0                                  # corner radius at the free end
PLUNGER_D = 3.2
PLUNGER_GAP = 0.4                               # plunger to switch at rest

# Lettering, all engraved in the cover top. It is drawn as single-line strokes (tscircuit's alphabet, from
# lib/glyphs.ts) thickened to TEXT_STROKE, so the stroke width is exactly what the printer is told. 1.0 mm is
# two and a half 0.4 mm lines, and with 1.0 mm between letters the gaps and the letter counters stay open.
ENGRAVE = 0.6                   # 3 layers at 0.2 mm
TEXT_CAP = 3.8                  # height of the letter centre lines. The printed letter is TEXT_STROKE taller.
TEXT_STROKE = 1.0
TEXT_GAP = 1.0                  # between neighbouring letters
SIGN_LEN, SIGN_T = 3.8, 1.0     # + and - signs above the WAGO push buttons
SIGN_Y = -18.0
# name beside each pair of button windows: (text, which terminal, side). Both go to the right of their window.
TERMINAL_LABELS = [("SPK", "J_SPK"), ("24V", "J_PWR")]
TERMINAL_LABEL_GAP = 1.0        # window edge to the first letter
SWITCH_LABELS = [("RST", -4.0), ("BOOT", -11.0)]   # beside the root of each tongue
SWITCH_LABEL_X = -15.9          # text start (left aligned). A small arrow points at the tongue.
USB_LABEL = ("USB", -32.0, USB_Y)                   # above the USB-C pocket, left aligned
VENT_SLOTS = [(4.0, -6.0), (6.0, -6.0), (8.0, -6.0)]  # over the amplifier
VENT_W, VENT_L = 1.2, 8.0

# Snap tabs on the tray: (side, position along that side). Each tab stands just inside the cover wall,
# and its barb clicks into a blind recess in the inside of the wall, so nothing shows outside.
# Positions avoid the corner posts, the WAGO pins and the USB-C receptacle pegs.
SNAPS = [("top", -15), ("top", 15), ("bottom", -5), ("bottom", 22), ("left", -12), ("right", 0)]
SNAP_W = 8.0          # tab width along the wall
SNAP_T = 1.0          # tab thickness (flexes inward)
SNAP_GAP = 0.2        # tab outer face to the cover wall
SNAP_ROOT = 0.8       # the tab rises from a pocket in the tray plate, from this height, for a longer spring
SNAP_TOP = 3.6        # tab top above the tray plate (the board underside is 4.4 above it)
BARB = 0.7            # barb depth from the tab face. It reaches 0.5 into the wall recess.
RECESS_DEPTH = 0.8    # blind recess in the cover wall
RECESS_CLEAR = 0.15   # recess clearance round the barb (Z and along the wall)

EARS = True
EAR_LEN, EAR_W, EAR_HOLE_D, EAR_Y = 10.0, 12.0, 4.4, 0.0
EAR_R = 3.5           # corner radius of the ear
PRY_NOTCH = (8.0, 1.0, 2.2)   # width, depth into the tray top, reach under the cover wall (back edge)

# ------------------------------------------------------------------ derived
OUT_W = BOARD_W + 2 * (CLEAR + WALL)
OUT_H = BOARD_H + 2 * (CLEAR + WALL)
OUT_R = BOARD_R + CLEAR + WALL
IN_W = BOARD_W + 2 * CLEAR
IN_H = BOARD_H + 2 * CLEAR
IN_R = BOARD_R + CLEAR

Z_BOARD_BOT = FLOOR + STANDOFF
Z_BOARD_TOP = Z_BOARD_BOT + BOARD_T
Z_ROOF_IN = Z_BOARD_TOP + ROOF_GAP
Z_TOP = Z_ROOF_IN + ROOF_T          # top of the cover
Z_SNAP_TOP = FLOOR + SNAP_TOP


# ------------------------------------------------------------------ helpers
def rrect(w, h, r, z0, z1, cx=0.0, cy=0.0):
    return (cq.Workplane("XY").workplane(offset=z0).center(cx, cy)
            .rect(w, h).extrude(z1 - z0).edges("|Z").fillet(r))


def cyl(x, y, d, z0, z1):
    return cq.Workplane("XY").workplane(offset=z0).center(x, y).circle(d / 2).extrude(z1 - z0)


def box(x0, y0, z0, x1, y1, z1):
    return (cq.Workplane("XY").box(x1 - x0, y1 - y0, z1 - z0, centered=False)
            .translate((x0, y0, z0)))


def rbox(x0, y0, z0, x1, y1, z1, r, side="<X"):
    """Box with the two vertical edges on one side rounded."""
    return box(x0, y0, z0, x1, y1, z1).edges("|Z").edges(side).fillet(r)


def wago_hole_xs(xmid):
    """X centres of the two wire entries of a terminal whose pole mid-point is xmid."""
    return xmid + 5.5 - WAGO_HOLE_Z[0], xmid + 5.5 - WAGO_HOLE_Z[1]


def yz_prism(yc, zc, w, h, x0, x1, r):
    """Rounded rectangle w (along Y) by h (along Z) centred at (yc, zc), extruded from x0 to x1."""
    return (cq.Workplane("YZ").workplane(offset=x0).center(yc, zc).rect(w, h)
            .extrude(x1 - x0).edges("|X").fillet(r))


_GLYPHS = None
def glyphs():
    """Stroke-font data from lib/glyphs.ts: character -> list of segments [x1, y1, x2, y2] in em units."""
    global _GLYPHS
    if _GLYPHS is None:
        src = open(os.path.join(ROOT, "lib", "glyphs.ts")).read()
        _GLYPHS = json.loads(src[src.index("GLYPHS: Record<string, number[][]> = ") + len("GLYPHS: Record<string, number[][]> = "):].strip())
    return _GLYPHS
def chain(segs):
    """Join consecutive segments that share an end point into polylines."""
    lines, cur = [], None
    for x1, y1, x2, y2 in segs:
        if cur and abs(cur[-1][0] - x1) < 1e-6 and abs(cur[-1][1] - y1) < 1e-6:
            cur.append((x2, y2))
        else:
            cur = [(x1, y1), (x2, y2)]
            lines.append(cur)
    return lines
def stroke_text_geom(txt, cap=TEXT_CAP, stroke=TEXT_STROKE, gap=TEXT_GAP):
    """Shapely shape of txt with uniform strokes. Outer left edge at x=0, capital centre line at y=0.
    Returns (geometry, outer width)."""
    G, size, cur, parts = glyphs(), cap / 0.678, 0.0, []
    for ch in txt:
        segs = G[ch]
        xs = [v for sg in segs for v in (sg[0], sg[2])]
        x0, x1 = min(xs), max(xs)
        ox = cur + stroke / 2 - x0 * size
        for pl in chain(segs):
            parts.append(LineString([(ox + x * size, (y - 0.39) * size) for x, y in pl]).buffer(stroke / 2, resolution=8))
        cur += (x1 - x0) * size + stroke + gap
    return unary_union(parts), cur - gap
def polys_to_solid(geom, z0, z1):
    """Extrude a shapely polygon (or several) from z0 to z1."""
    out = []
    for poly in (geom.geoms if hasattr(geom, "geoms") else [geom]):
        poly = poly.simplify(0.015)
        sol = cq.Workplane("XY").workplane(offset=z0).polyline(list(poly.exterior.coords)[:-1]).close().extrude(z1 - z0)
        for ring in poly.interiors:
            sol = sol.cut(cq.Workplane("XY").workplane(offset=z0 - 1).polyline(list(ring.coords)[:-1]).close().extrude(z1 - z0 + 2))
        out.append(sol)
    return union_all(out)
def union_all(shapes):
    out = shapes[0]
    for s in shapes[1:]:
        out = out.union(s)
    return out


# Snap tabs are built in a local frame: u runs along the wall, v points out through the wall with v=0 on
# the inside face of the cover wall, z is world Z. to_world() turns that into place on one side.
def to_world(shape, side, pos):
    ang, (cx, cy) = {"top": (0, (pos, IN_H / 2)), "bottom": (180, (pos, -IN_H / 2)),
                     "right": (-90, (IN_W / 2, pos)), "left": (90, (-IN_W / 2, pos))}[side]
    return shape.rotate((0, 0, 0), (0, 0, 1), ang).translate((cx, cy, 0))


def snap_local_tab():
    v1 = -SNAP_GAP
    v0 = v1 - SNAP_T
    tab = box(-SNAP_W / 2, v0, SNAP_ROOT, SNAP_W / 2, v1, Z_SNAP_TOP)
    tab = tab.edges("|Y and >Z").chamfer(0.3)
    # barb profile in (v, z): long lead-in ramp at the top, a shorter retaining ramp below
    zt = Z_SNAP_TOP
    pts = [(v1 - 0.01, zt), (v1 + BARB, zt - 1.6), (v1 + BARB, zt - 2.0), (v1 - 0.01, zt - 2.6)]
    barb = (cq.Workplane("YZ").workplane(offset=-SNAP_W / 2 + 0.5).polyline(pts).close()
            .extrude(SNAP_W - 1.0))
    return tab.union(barb)


def snap_local_pocket():
    """Pocket in the tray plate round the tab root, so the tab springs from below the plate top."""
    v1 = -SNAP_GAP
    return box(-SNAP_W / 2 - 0.5, v1 - SNAP_T - 1.0, SNAP_ROOT, SNAP_W / 2 + 0.5, v1 + 0.5, FLOOR + 1)


def snap_local_recess():
    zt = Z_SNAP_TOP
    w = SNAP_W - 1.0 + 2 * RECESS_CLEAR
    return box(-w / 2, -0.5, zt - 2.6 - RECESS_CLEAR, w / 2, RECESS_DEPTH, zt)


# --------------------------------------------------------------------- tray
def build_tray():
    tray = rrect(OUT_W, OUT_H, OUT_R, 0, FLOOR)
    tray = tray.faces("<Z").edges().fillet(FILLET_BOTTOM)
    tray = tray.faces(">Z").edges().chamfer(SEAM_CHAMFER)

    if EARS:
        for sx in (-1, 1):
            x_in, x_out = sx * (OUT_W / 2 - 2.0), sx * (OUT_W / 2 + EAR_LEN)
            ear = box(min(x_in, x_out), EAR_Y - EAR_W / 2, 0, max(x_in, x_out), EAR_Y + EAR_W / 2, FLOOR)
            ear = ear.edges("|Z").edges(">X" if sx > 0 else "<X").fillet(EAR_R)
            ear = ear.faces("<Z").edges().fillet(0.8)
            tray = tray.union(ear)
            tray = tray.cut(cyl(sx * (OUT_W / 2 + EAR_LEN - 5.5), EAR_Y, EAR_HOLE_D, -1, FLOOR + 1))

    for x, y in HOLES:
        tray = tray.union(cyl(x, y, POST_D, FLOOR - 0.01, Z_BOARD_BOT))
        pin = cyl(x, y, PIN_D, Z_BOARD_BOT - 0.01, Z_BOARD_TOP + PIN_ABOVE).faces(">Z").edges().chamfer(0.4)
        tray = tray.union(pin)
    for name, (xa, xb) in WAGO_BUTTONS.items():
        tray = tray.union(cyl((xa + xb) / 2, WAGO_Y_CENTRE, WAGO_PILLAR_D, FLOOR - 0.01, Z_BOARD_BOT))

    for side, pos in SNAPS:
        tray = tray.cut(to_world(snap_local_pocket(), side, pos))
        tray = tray.union(to_world(snap_local_tab(), side, pos))

    # pry notch: a shallow slot in the tray top under the middle of the back wall. A small screwdriver
    # goes in here to lever the cover off.
    w, d, reach = PRY_NOTCH
    tray = tray.cut(box(-w / 2, OUT_H / 2 - reach, FLOOR - d, w / 2, OUT_H / 2 + 1, FLOOR + 1))
    return tray


# -------------------------------------------------------------------- cover
def cover_engraving():
    """Everything engraved into the cover top, as one solid from ENGRAVE deep up past the surface."""
    z_e = Z_TOP - ENGRAVE
    h = ENGRAVE + 1
    shapes = []
    def text(txt, x, y, align="left"):
        g, w = stroke_text_geom(txt)
        x0 = {"left": x, "right": x - w, "centre": x - w / 2}[align]
        shapes.append(polys_to_solid(affinity.translate(g, x0, y), z_e, Z_TOP + 1))
    # + and - above each WAGO push-button window (left pole +, right pole -)
    for name, (xa, xb) in WAGO_BUTTONS.items():
        for kind, bx in (("+", xa + WAGO_BTN_DX), ("-", xb + WAGO_BTN_DX)):
            bar = box(bx - SIGN_LEN / 2, SIGN_Y - SIGN_T / 2, z_e, bx + SIGN_LEN / 2, SIGN_Y + SIGN_T / 2, Z_TOP + 1)
            if kind == "+":
                bar = bar.union(box(bx - SIGN_T / 2, SIGN_Y - SIGN_LEN / 2, z_e,
                                    bx + SIGN_T / 2, SIGN_Y + SIGN_LEN / 2, Z_TOP + 1))
            shapes.append(bar)
    # name of each terminal, to the right of its pair of windows
    for txt, name in TERMINAL_LABELS:
        xa, xb = WAGO_BUTTONS[name]
        text(txt, xb + WAGO_BTN_DX + WAGO_BUTTON_WIN[0] / 2 + TERMINAL_LABEL_GAP, WAGO_BUTTON_Y)
    # RST and BOOT, with an arrow pointing at the tongue
    for txt, ty in SWITCH_LABELS:
        text(txt, SWITCH_LABEL_X, ty)
        shapes.append(cq.Workplane("XY").workplane(offset=z_e)
                      .polyline([(SWITCH_LABEL_X - 1.6, ty + 1.2), (SWITCH_LABEL_X - 1.6, ty - 1.2),
                                 (SWITCH_LABEL_X - 3.2, ty)]).close().extrude(h))
    txt, x, y = USB_LABEL
    text(txt, x, y)
    return union_all(shapes)
def cover_inlay():
    """Solid that fills the engraving exactly (flush with the cover top). Print it in a second colour."""
    return cover_engraving().intersect(box(-60, -60, Z_TOP - ENGRAVE, 60, 60, Z_TOP))


def build_cover():
    cover = rrect(OUT_W, OUT_H, OUT_R, FLOOR, Z_TOP)
    cover = cover.faces(">Z").edges().fillet(FILLET_TOP)
    cover = cover.faces("<Z").edges().chamfer(SEAM_CHAMFER)
    cover = cover.cut(rrect(IN_W, IN_H, IN_R, FLOOR - 1, Z_ROOF_IN))
    # lead-in on the inside bottom edge of the walls
    li = COVER_LEAD_IN
    lead_in = (cq.Workplane("XY").workplane(offset=FLOOR - 0.01).sketch()
               .rect(IN_W + 2 * li, IN_H + 2 * li).vertices().fillet(IN_R + li).finalize()
               .extrude(li + 0.01, taper=45))
    cover = cover.cut(lead_in)

    cover = cover.union(board_lip())

    cover = cover.union(led_block())
    cover = cover.cut(led_channels())
    cover = cover.cut(led_windows())

    # flexible RST / BOOT buttons: a thin tongue cut free of the roof, plunger underneath
    z_tongue_bot = Z_TOP - TONGUE_T
    z_plunger_bot = Z_BOARD_TOP + SWITCH_TOP + PLUNGER_GAP
    for x, y in SWITCHES:
        xr = x + TONGUE_REACH                       # root of the tongue
        xf = x - TONGUE_FREE                        # free end
        hw = TONGUE_W / 2
        cover = cover.cut(rbox(xf, y - hw, Z_ROOF_IN - 1, xr - 1.0, y + hw, z_tongue_bot, TONGUE_R))
        outer = rbox(xf - TONGUE_SLOT, y - hw - TONGUE_SLOT, Z_ROOF_IN - 1, xr, y + hw + TONGUE_SLOT,
                     Z_TOP + 1, TONGUE_R + TONGUE_SLOT)
        tongue = rbox(xf, y - hw, Z_ROOF_IN - 2, xr + 1.0, y + hw, Z_TOP + 2, TONGUE_R)
        cover = cover.cut(outer.cut(tongue))
        cover = cover.union(cyl(x, y, PLUNGER_D, z_plunger_bot, z_tongue_bot + 0.01))

    # WAGO push-button windows, centred on the real buttons
    for name, (xa, xb) in WAGO_BUTTONS.items():
        for bx in (xa, xb):
            wx, wy = WAGO_BUTTON_WIN
            cx = bx + WAGO_BTN_DX
            cover = cover.cut(box(cx - wx / 2, WAGO_BUTTON_Y - wy / 2, Z_ROOF_IN - 0.5,
                                  cx + wx / 2, WAGO_BUTTON_Y + wy / 2, Z_TOP + 1))

    # one window per WAGO terminal in the front wall, just big enough to show the two wire entries
    for name, (xa, xb) in WAGO_BUTTONS.items():
        h1, h2 = wago_hole_xs((xa + xb) / 2)
        wx0 = min(h1, h2) - WAGO_HOLE_W / 2 - WAGO_WIN_MARGIN
        wx1 = max(h1, h2) + WAGO_HOLE_W / 2 + WAGO_WIN_MARGIN
        cover = cover.cut(box(wx0, -(OUT_H / 2) - 1, Z_BOARD_TOP + WAGO_HOLE_H0 - WAGO_WIN_MARGIN,
                              wx1, -(IN_H / 2) + 0.5, Z_BOARD_TOP + WAGO_HOLE_H1 + WAGO_WIN_MARGIN))

    # USB-C: a pocket in the left wall that takes the plug overmould, closed off at the bottom by a thin
    # plate with a socket-sized opening. The overmould stops against the plate, the plug shell goes through.
    zc = Z_BOARD_TOP + USB_Z
    pw, ph = USB_PLUG
    collar = yz_prism(USB_Y, zc, pw + 2 * USB_PLATE_MARGIN, ph + 2 * USB_PLATE_MARGIN,
                      -OUT_W / 2 + 1.0, USB_PLATE_BACK, 2.0)
    collar = collar.intersect(box(-60, -60, Z_BOARD_TOP + 0.05, 0, 60, 60))     # clear of the board edge
    cover = cover.union(collar)
    cover = cover.cut(yz_prism(USB_Y, zc, pw, ph, -OUT_W / 2 - 1, USB_POCKET_BOTTOM, USB_POCKET_R))
    cover = cover.cut(yz_prism(USB_Y, zc, USB_SOCKET[0], USB_SOCKET[1], USB_POCKET_BOTTOM - 0.5,
                               USB_PLATE_BACK + 0.5, 1.5))

    # vent slots over the amplifier
    for x, y in VENT_SLOTS:
        cover = cover.cut(box(x - VENT_W / 2, y - VENT_L / 2, Z_ROOF_IN - 0.5,
                              x + VENT_W / 2, y + VENT_L / 2, Z_TOP + 1))

    # blind recesses for the snap barbs, on the inside of the walls
    for side, pos in SNAPS:
        cover = cover.cut(to_world(snap_local_recess(), side, pos))

    # engraved lettering. The same shapes, as solids, are the inlay part for a second colour.
    cover = cover.cut(cover_engraving())
    return cover


def led_block():
    """Solid light block against the left wall. led_channels() is cut from it (and the lip)."""
    x0, y0, x1, y1 = LED_BLOCK
    zb = Z_BOARD_TOP + LIP_GAP
    z_in = Z_BOARD_TOP + LED_CHANNEL_H + LED_BLOCK_TOP        # top at the inner (+X) end
    z_wall = min(z_in + (x1 - x0), Z_ROOF_IN)                 # 45 degree slope up to the wall
    prof = [(x0, zb), (x1, zb), (x1, z_in), (x0, z_wall)]
    return (cq.Workplane("XZ").polyline(prof).close().extrude(-(y1 - y0)).translate((0, y0, 0)))


def led_channels():
    """One closed channel per LED, from over the LED to its window in the wall, plus the window."""
    x0 = LED_BLOCK[0]
    zb = Z_BOARD_TOP
    w = LED_CHANNEL_W / 2
    cuts = []
    for lx, ly in LEDS:
        # channel from the wall to over the LED, open underneath to the board
        cuts.append(box(x0 - 0.01, ly - w, zb - 1, lx, ly + w, zb + LED_CHANNEL_H))
        # reflector: 45 degree ceiling from the channel height over the LED down to the far end
        drop = LED_REFLECTOR_END - lx
        wedge = (cq.Workplane("XZ").polyline([(lx - 0.01, zb - 1), (lx - 0.01, zb + LED_CHANNEL_H),
                                               (LED_REFLECTOR_END, zb + LED_CHANNEL_H - drop),
                                               (LED_REFLECTOR_END, zb - 1)]).close()
                 .extrude(w, both=True).translate((0, ly, 0)))
        cuts.append(wedge)
    return union_all(cuts)


def led_windows():
    """Round windows through the left wall, one in front of each LED channel."""
    r = LED_WINDOW_D / 2
    return union_all([cq.Workplane("YZ").workplane(offset=-OUT_W / 2 - 1).center(ly, Z_BOARD_TOP + LED_WINDOW_Z)
                      .circle(r).extrude(OUT_W / 2 + 1 + LED_BLOCK[0] + 0.5) for lx, ly in LEDS])


def board_lip():
    """Ring on the inside of the walls that presses on the board edge, with gaps round edge parts."""
    z0 = Z_BOARD_TOP + LIP_GAP
    z1 = z0 + LIP_H
    w, h, r = IN_W - 2 * LIP_W, IN_H - 2 * LIP_W, max(IN_R - LIP_W, 0.5)
    ring = rrect(IN_W + 0.02, IN_H + 0.02, IN_R + 0.01, z0, z1 + LIP_W)
    ring = ring.cut(rrect(w, h, r, z0 - 1, z1))
    slope = (cq.Workplane("XY").workplane(offset=z1 - 0.001).sketch()
             .rect(w, h).vertices().fillet(r).finalize().extrude(LIP_W + 0.002, taper=-45))
    ring = ring.cut(slope)
    c = LIP_PART_CLEAR
    for name, s in keepout_solids().items():
        if name.startswith("usb_plug") or "_wire_entry_" in name or "_pin_" in name:
            continue
        bb = s.val().BoundingBox()
        if bb.zmax <= Z_BOARD_TOP + 0.01:
            continue
        ring = ring.cut(box(bb.xmin - c, bb.ymin - c, z0 - 1, bb.xmax + c, bb.ymax + c, z1 + LIP_W + 1))
    return ring


def build_usb_blank(ribs=True, clear=None, marks=0):
    """Push-in blanking plug for the USB-C pocket, in assembled position. Face flush with the wall.
    `marks` drills that many small dimples in the back, to tell test variants apart."""
    zc = Z_BOARD_TOP + USB_Z
    pw, ph = USB_PLUG
    x_face, x_back = -OUT_W / 2, USB_POCKET_BOTTOM - BLANK_BACK_GAP
    c = BLANK_CLEAR if clear is None else clear
    plug = yz_prism(USB_Y, zc, pw - 2 * c, ph - 2 * c, x_face, x_back, USB_POCKET_R - c)
    plug = plug.faces(">X").edges().chamfer(0.3)          # lead-in at the back
    if ribs:
        rw, rh = BLANK_RIB
        for dy in BLANK_RIB_Y:                            # top and bottom faces
            for sz in (-1, 1):
                z_face = zc + sz * (ph / 2 - c)
                plug = plug.union(box(x_face + 0.6, USB_Y + dy - rw / 2, min(z_face, z_face + sz * rh),
                                      x_back - 0.4, USB_Y + dy + rw / 2, max(z_face, z_face + sz * rh)))
        for dz in BLANK_RIB_Z:                            # left and right faces
            for sy in (-1, 1):
                y_face = USB_Y + sy * (pw / 2 - c)
                plug = plug.union(box(x_face + 0.6, min(y_face, y_face + sy * rh), zc + dz - rw / 2,
                                      x_back - 0.4, max(y_face, y_face + sy * rh), zc + dz + rw / 2))
    nw, nd, nh = BLANK_NOTCH
    plug = plug.cut(box(x_face - 1, USB_Y - nw / 2, zc + ph / 2 - c - nh, x_face + nd, USB_Y + nw / 2, zc + ph))
    for i in range(marks):
        plug = plug.cut(cq.Workplane("YZ").workplane(offset=x_back - 0.5).center(USB_Y + (i - (marks - 1) / 2) * 2.0, zc)
                        .circle(0.6).extrude(1.0))
    return plug
def usb_blank_test_plate():
    """The blanking plug at BLANK_TEST_CLEARS, laid out on one plate, 1 / 2 / 3 dimples on the back."""
    plugs, y_off = [], 0.0
    for i, c in enumerate(BLANK_TEST_CLEARS):
        p = blank_print_orientation(build_usb_blank(clear=c, marks=i + 1))
        bb = p.val().BoundingBox()
        plugs.append(p.translate((-bb.xmin, -bb.ymin + y_off, -bb.zmin)))
        y_off += (bb.ymax - bb.ymin) + 4.0
    return union_all(plugs)
def blank_print_orientation(plug):
    """Face down on the bed."""
    return plug.rotate((0, 0, 0), (0, 1, 0), -90)


def print_orientation(shape):
    """Cover top face down on the bed."""
    return shape.rotate((0, 0, 0), (1, 0, 0), 180).translate((0, 0, Z_TOP))


# -------------------------------------------------------------- board dummy
def wago_solid(xmid):
    """WAGO 235-402 from the STEP file, placed on the board frame, above the board only.
    STEP axes: x is the depth with the wire holes on the +x face, y is the height (pins go below 0),
    z is the width. The wire face must point at the board edge (-Y). Pins are on a 5 mm grid centred
    on STEP x = -2.5, z = 5.5, which sit at X = xmid +/- 2.5, Y = -23.9 +/- 2.5."""
    step = cq.importers.importStep(os.path.join(ROOT, "cad", "235-402_331-000.step"))
    m = cq.Matrix([[0, 0, -1, xmid + 5.5], [-1, 0, 0, WAGO_Y_CENTRE - 2.5], [0, 1, 0, 0]])
    shape = step.val().transformGeometry(m)
    return cq.Workplane("XY").add(shape).intersect(box(-60, -60, 0, 60, 60, 40))


def build_board_dummy(min_height=1.0):
    """Printable fit-check model of the board: PCB slab plus the tall parts as boxes.
    Prints bottom-down, no supports. The WAGO pins under the board are left out."""
    with open(os.path.join(HERE, "keepout.json")) as f:
        comps = json.load(f)["components"]
    dummy = rrect(BOARD_W, BOARD_H, BOARD_R, 0, BOARD_T)
    for x, y in HOLES:
        dummy = dummy.cut(cyl(x, y, HOLE_D + DUMMY_HOLE_COMP, -1, BOARD_T + 1))
    for name, (x0, y0, h0, x1, y1, h1) in comps.items():
        if h1 >= min_height and h1 > 0:
            dummy = dummy.union(box(x0, y0, BOARD_T - 0.01, x1, y1, BOARD_T + h1))
    for name, (xa, xb) in WAGO_BUTTONS.items():
        dummy = dummy.union(wago_solid((xa + xb) / 2).translate((0, 0, BOARD_T)))
    return dummy


# ---------------------------------------------------------------- fit check
def button_solids(tag, bx, shift=(0.0, 0.0)):
    """The stem and flared cap of one WAGO push button, as measured from the STEP model, moved by `shift`."""
    cx, dy = bx + WAGO_BTN_DX + shift[0], shift[1]
    return {
        tag + "_stem": box(cx - BTN_STEM_X / 2, BTN_STEM_Y[0] + dy, Z_BOARD_TOP + BTN_BODY_TOP,
                           cx + BTN_STEM_X / 2, BTN_STEM_Y[1] + dy, Z_BOARD_TOP + BTN_CAP_Z[0]),
        tag + "_cap": box(cx - BTN_CAP[0] / 2, WAGO_BUTTON_Y - BTN_CAP[1] / 2 + dy, Z_BOARD_TOP + BTN_CAP_Z[0],
                          cx + BTN_CAP[0] / 2, WAGO_BUTTON_Y + BTN_CAP[1] / 2 + dy, Z_BOARD_TOP + BTN_CAP_Z[1]),
    }
def button_tolerance_check(cover):
    """The cover goes on from above, so each cap has to pass through its window. Sweep the cap footprint
    down through the roof, with the board off-centre by BTN_SHIFT in every direction, and require no contact."""
    problems = []
    for dx in (-BTN_SHIFT, 0, BTN_SHIFT):
        for dy in (-BTN_SHIFT, 0, BTN_SHIFT):
            for name, (xa, xb) in WAGO_BUTTONS.items():
                for bx in (xa, xb):
                    cx = bx + WAGO_BTN_DX + dx
                    sweep = box(cx - BTN_CAP[0] / 2, WAGO_BUTTON_Y - BTN_CAP[1] / 2 + dy, Z_ROOF_IN - 1,
                                cx + BTN_CAP[0] / 2, WAGO_BUTTON_Y + BTN_CAP[1] / 2 + dy, Z_TOP + 1)
                    v = volume(cover.intersect(sweep))
                    if v > 0.01:
                        problems.append((f"{name} button {bx} cap sweep, board off by ({dx}, {dy})", round(v, 2)))
    return problems
def keepout_solids():
    with open(os.path.join(HERE, "keepout.json")) as f:
        comps = json.load(f)["components"]
    solids = {}
    for name, (x0, y0, h0, x1, y1, h1) in comps.items():
        solids[name] = box(x0, y0, Z_BOARD_TOP + h0, x1, y1, Z_BOARD_TOP + h1)
    # WAGO 235-402 (see wago_solid for the axis mapping). Body 11 wide x 12.6 deep x 9.1 tall, wire face
    # flush with the board edge at Y = -31. Push buttons: see button_solids().
    for name, (xa, xb) in WAGO_BUTTONS.items():
        xm = (xa + xb) / 2
        solids[name + "_body"] = box(xm - 5.5, -31.0, Z_BOARD_TOP, xm + 5.5, -18.4, Z_BOARD_TOP + 9.1)
        for bx in (xa, xb):
            solids.update(button_solids(f"{name}_button_{bx}", bx))
        for i, hx in enumerate(wago_hole_xs(xm)):      # wire corridors must stay open through the wall
            solids[f"{name}_wire_entry_{i}"] = box(hx - WAGO_HOLE_W / 2, -31.2 - WALL - 2, Z_BOARD_TOP + WAGO_HOLE_H0,
                                                   hx + WAGO_HOLE_W / 2, -31.0, Z_BOARD_TOP + WAGO_HOLE_H1)
        for px in (xa, xb):
            for py in (WAGO_Y_CENTRE - 2.5, WAGO_Y_CENTRE + 2.5):
                solids[f"{name}_pin_{px}_{py}"] = box(px - 0.6, py - 0.6, Z_BOARD_BOT - 3.6, px + 0.6, py + 0.6, Z_BOARD_BOT)
    # USB-C: the plug shell and overmould must pass the wall and pocket, then the plate opening
    zc = Z_BOARD_TOP + USB_Z
    solids["usb_plug_shell"] = box(-OUT_W / 2 - 3, USB_Y - 4.125, zc - 1.2, -36.4, USB_Y + 4.125, zc + 1.2)
    solids["usb_receptacle_face"] = box(-36.55, 2.53, Z_BOARD_TOP + 0.05, -36.0, 11.47, Z_BOARD_TOP + 3.25)
    return solids


def volume(wp):
    return sum(s.Volume() for s in wp.solids().vals()) if wp.vals() else 0.0


def fit_check(tray, cover):
    board = rrect(BOARD_W, BOARD_H, BOARD_R, Z_BOARD_BOT, Z_BOARD_TOP)
    for x, y in HOLES:
        board = board.cut(cyl(x, y, HOLE_D, Z_BOARD_BOT - 1, Z_BOARD_TOP + 1))
    problems = []
    v = volume(tray.intersect(cover))
    if v > 0.05:
        problems.append(("tray", "cover", round(v, 2)))
    blank = build_usb_blank(ribs=False)          # the ribs overlap the pocket on purpose
    for other_name, other in [("cover", cover), ("board", board)] + [
            (n, s) for n, s in keepout_solids().items() if not n.startswith("usb_plug")]:
        v = volume(blank.intersect(other))
        if v > 0.05:
            problems.append(("usb_blank", other_name, round(v, 2)))
    for part_name, part in (("tray", tray), ("cover", cover)):
        v = volume(part.intersect(board))
        if v > 0.05:
            problems.append((part_name, "board", round(v, 2)))
        for name, s in keepout_solids().items():
            vol = volume(part.intersect(s))
            if vol > 0.05:
                problems.append((part_name, name, round(vol, 2)))
    return problems


def engraving_check():
    """Lettering must not run into a hole in the roof or off the flat top face."""
    eng = cover_engraving()
    bb = eng.val().BoundingBox()
    problems = []
    flat = (OUT_W / 2 - FILLET_TOP - 0.5, OUT_H / 2 - FILLET_TOP - 0.5)
    if bb.xmin < -flat[0] or bb.xmax > flat[0] or bb.ymin < -flat[1] or bb.ymax > flat[1]:
        problems.append("lettering runs onto the edge rounding")
    holes = []
    for name, (xa, xb) in WAGO_BUTTONS.items():
        for bx in (xa, xb):
            wx, wy = WAGO_BUTTON_WIN
            holes.append(box(bx + WAGO_BTN_DX - wx / 2 - 0.8, WAGO_BUTTON_Y - wy / 2 - 0.8, 0,
                             bx + WAGO_BTN_DX + wx / 2 + 0.8, WAGO_BUTTON_Y + wy / 2 + 0.8, 40))
    for x, y in SWITCHES:
        holes.append(box(x - TONGUE_FREE - 1.6, y - TONGUE_W / 2 - 1.6, 0, x + TONGUE_REACH + 0.8,
                         y + TONGUE_W / 2 + 1.6, 40))
    for x, y in VENT_SLOTS:
        holes.append(box(x - VENT_W / 2 - 0.8, y - VENT_L / 2 - 0.8, 0, x + VENT_W / 2 + 0.8, y + VENT_L / 2 + 0.8, 40))
    for i, h in enumerate(holes):
        if volume(eng.intersect(h)) > 0.001:
            problems.append(f"lettering within 0.8 mm of roof opening {i}")
    return problems


# --------------------------------------------------------------------- main
def export(shape, name):
    os.makedirs(os.path.join(HERE, "stl"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "step"), exist_ok=True)
    cq.exporters.export(shape, os.path.join(HERE, "stl", name + ".stl"), tolerance=0.01, angularTolerance=0.1)
    cq.exporters.export(shape, os.path.join(HERE, "step", name + ".step"))


def show(tray, cover, inlay, dummy, blank):
    """Send the assembly, exploded, to a running OCP CAD Viewer. Start the browser viewer first with
    `python -m ocp_viewer` (pip install ocp_viewer), or use the OCP CAD Viewer editor extension."""
    try:
        from ocp_viewer import show as ocp_show
    except ImportError:
        from ocp_vscode import show as ocp_show
    explode = 30.0
    ocp_show(tray, dummy.translate((0, 0, Z_BOARD_BOT)),
             cover.translate((0, 0, explode)), inlay.translate((0, 0, explode)),
             blank.translate((-12, 0, explode)),
             names=["tray", "board_dummy", "cover", "cover_inlay", "usb_blank"],
             colors=["#3a3a3a", "#1f7a3a", "#d9d9d9", "#222222", "#b0b0b0"])


if __name__ == "__main__":
    tray, cover = build_tray(), build_cover()
    print(f"outer {OUT_W:.1f} x {OUT_H:.1f} x {Z_TOP:.1f} mm (ears add {EAR_LEN:.0f} mm each side)")
    print(f"tray plate z=0..{FLOOR:.1f}, board z={Z_BOARD_BOT:.1f}..{Z_BOARD_TOP:.1f}, "
          f"roof z={Z_ROOF_IN:.1f}..{Z_TOP:.1f}")
    if "--no-check" not in sys.argv:
        problems = fit_check(tray, cover) + engraving_check() + button_tolerance_check(cover)
        print("fit check:", "clear" if not problems else problems)
    inlay = cover_inlay()
    dummy = build_board_dummy()
    export(tray, "tray")
    export(print_orientation(cover), "cover_print")
    export(print_orientation(inlay), "cover_print_inlay")
    export(cover, "cover_assembled")
    export(dummy, "board_dummy")
    blank = build_usb_blank()
    bb = blank_print_orientation(blank).val().BoundingBox()
    export(blank_print_orientation(blank).translate((-bb.xmin, -bb.ymin, -bb.zmin)), "usb_blank")
    export(usb_blank_test_plate(), "usb_blank_test")
    print("exported stl/ and step/")
    if "--show" in sys.argv:
        show(tray, cover, inlay, dummy, blank)
