"""Parametric 3D-printable enclosure for the Jarvis Speaker board (third design).

Two parts that clip together, no screws:
  tray  floor, four walls, board posts with locating pins, mounting ears.
        Prints floor-down, no supports. Stays on the speaker.
  lid   a flat roof plate that drops into the tray, flush with the rim, and snaps in. Six in-plane
        spring arms with barbs hook into windows in the tray walls. The RST and
        BOOT buttons are flexible tongues in the plate with a plunger underneath.
        Prints roof-down, no supports.

Board coordinates (mm): origin at the board centre, +X right, +Y up when the
board is viewed from the component side, the same as index.circuit.tsx.
Enclosure Z runs from the underside of the tray (0) up.

Run:  python enclosure.py             builds ./stl and ./step, runs the fit check
      python enclosure.py --no-check  skips the fit check
Needs:  pip install cadquery
"""
import json
import os
import sys

import cadquery as cq

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# ----------------------------------------------------------------- parameters
BOARD_W, BOARD_H, BOARD_R, BOARD_T = 74.0, 62.0, 4.0, 1.6
HOLES = [(-33, 27), (33, 27), (-33, -27), (33, -27)]   # M3 mounting holes, 3.2 mm
HOLE_D = 3.2
DUMMY_HOLE_COMP = 0.3  # board_dummy.stl holes are drawn this much larger, because printed holes come out
                       # about 0.2 to 0.3 mm small. Printed, they should measure about 3.2 mm.

CLEAR = 0.35          # gap between the board edge and the inside of the wall
WALL = 2.4
FLOOR = 2.4           # tray floor thickness
STANDOFF = 4.4        # board underside to tray floor (WAGO pins stick out 3.6 mm)
ROOF_GAP = 10.9       # board top to roof underside (bulk caps are 10.05 mm tall)
ROOF_T = 3.2          # thick enough to leave 1.3 mm of wall above the snap windows
BEZEL = 0.0           # lid is flush with the top of the walls

FILLET_BOTTOM = 1.2   # rounding of the bottom outer edge
FILLET_TOP = 1.7      # rounding of the top outer edge of the walls (the pronounced bevel)
LEAD_IN = 0.3         # 45 degree chamfer on the inside top edge of the walls. The wall is 2.4, so
                      # FILLET_TOP + LEAD_IN must stay well under 2.4 or the rim becomes a knife edge
LID_CHAMFER = 0.3     # chamfer on the visible top edge of the lid plate

POST_D = 7.6          # tray posts
PIN_D = 2.7           # locating pins through the 3.2 mm board holes. FDM pins print slightly fat and
                      # holes print slightly small, so 3.0 was too tight.
PIN_ABOVE = 0.5       # pin height above the board top
LID_POST_D = 5.6      # lid posts. R_QG sits 3.2 mm from the bottom-right hole.
LID_POST_GAP = 0.1    # lid post to board top
LID_POST_BORE_D, LID_POST_BORE_H = 3.6, 1.2

# WAGO 235-402 terminals (pole centres, front face flush with the board edge)
WAGO_Y_CENTRE = -23.9
WAGO_BUTTONS = {"J_SPK": (-22.5, -17.5), "J_PWR": (10.5, 15.5)}   # button X centres
WAGO_BUTTON_Y = -24.4          # button centre along Y (buttons span Y -26.4 to -22.4)
WAGO_BTN_DX = -0.1             # the real buttons sit 0.1 mm to the left of the pole centres (STEP model)
WAGO_BUTTON_WIN = (5.6, 5.4)   # roof window around each push button (X, Y). Buttons are 4.3 x 4.0.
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
# LEDs and RST/BOOT buttons
LEDS = [(-33.0, -16.0), (-33.0, -18.5)]        # LED_PWR, LED_WIFI (0603)
LED_BLOCK = (-35.0, -20.1, -31.0, -14.4)        # light block X0,Y0,X1,Y1
LED_BORE_D = 1.8
SWITCHES = [(-30.0, -4.0), (-30.0, -11.0)]      # RST, BOOT tact switch centres
SWITCH_TOP = 1.75                               # switch height above the board top
TONGUE_W = 5.5                                  # flexible button tongue width
TONGUE_FREE = 3.5                               # tongue past the plunger centre
TONGUE_REACH = 10.0                             # plunger to the root of the tongue
TONGUE_T = 1.0                                  # thin, flexing part
TONGUE_SLOT = 0.8
TONGUE_R = 2.0                                  # corner radius at the free end (width/2 would be a full round)
PLUNGER_D = 3.2
PLUNGER_GAP = 0.4                               # plunger to switch at rest

# Labels
LABEL_DEPTH_WALL = 0.8  # tray wall lettering: recess depth, filled flush by the inlay part
LABEL_ENGRAVE = 0.4     # engraved text on the lid top. Use 0.08 or 0.1 mm layers so this is whole layers.
LABEL_Z_FRONT = 19.2    # front wall text height (centre). Text must end below the top bevel.
LABEL_SIZE_FRONT = 3.4
SIGN_LEN, SIGN_T = 3.4, 0.9    # length and stroke of the + and - signs on the front wall
LID_SIGN_LEN, LID_SIGN_T = 3.0, 0.9
# Icons on the left wall, side by side just under the top bevel (the bevel starts at Z_W - FILLET_TOP).
# Viewed from outside the wall, right is -Y, so power is on the left and WiFi on the right, the same
# order as the LEDs. The pair is centred on the two LEDs (Y -17.25). Values are (Y centre, Z centre).
WALL_ICON_POWER = (-14.4, 17.8)
WALL_ICON_WIFI = (-19.5, 17.8)
BOLT_PTS = [(0.9, 2.4), (0.1, 1.15), (0.7, 1.15), (0.5, 0.0), (1.5, 1.45), (0.9, 1.45), (1.3, 2.4)]
BOLT_SCALE = 1.9                # bolt is 1.6 x 2.4 at 1.0
WIFI_DOT_R = 0.55
WIFI_DOT_DY = -1.3              # dot below the icon centre
WIFI_RINGS = [(1.0, 1.7), (2.3, 3.0)]   # inner and outer radius of each arc

SWITCH_LABELS = [("RST", -4.0), ("BOOT", -11.0)]   # engraved beside the root of each tongue
SWITCH_LABEL_X = -16.6      # text start (left aligned). A small arrow points at the tongue.
SWITCH_LABEL_SIZE = 3.4     # font size, about 2.5 mm cap height

VENT_SLOTS = [(4.0, -6.0), (6.0, -6.0), (8.0, -6.0)]  # over the amplifier
VENT_W, VENT_L = 1.2, 8.0

# Snap arms: (side, position along that side). Windows in the walls match.
# (side, position along the side, mirrored). Mirrored puts the barb at the other end of the arm.
SNAPS = [("top", -15, False), ("top", 15, False), ("right", 12, False), ("right", -16, False),
         ("bottom", -6.45, True), ("left", 18, False)]
PLATE_GAP = 0.25      # lid plate edge to the wall (printed plates come out fat, so not tighter)
SNAP_L = 12.0         # spring arm length
SNAP_AW = 1.8         # spring arm width (in the plate plane). Plate is thicker now, so narrower.
SNAP_SW = 1.4         # slot beside the arm
BARB = 0.9            # barb height beyond the plate edge
BARB_LEN = 5.0
SNAP_WIN_LEN = 8.5
SNAP_WIN_TOP = 1.9    # window top above the plate underside. Lower = firmer hold.

EARS = True
EAR_LEN, EAR_W, EAR_HOLE_D, EAR_Y = 10.0, 12.0, 4.4, 0.0
EAR_R = 3.5           # corner radius of the ear (not a full round nose)

# ------------------------------------------------------------------ derived
OUT_W = BOARD_W + 2 * (CLEAR + WALL)
OUT_H = BOARD_H + 2 * (CLEAR + WALL)
OUT_R = BOARD_R + CLEAR + WALL
IN_W = BOARD_W + 2 * CLEAR
IN_H = BOARD_H + 2 * CLEAR
IN_R = BOARD_R + CLEAR
PW, PH, PR = IN_W - 2 * PLATE_GAP, IN_H - 2 * PLATE_GAP, IN_R - PLATE_GAP

Z_BOARD_BOT = FLOOR + STANDOFF
Z_BOARD_TOP = Z_BOARD_BOT + BOARD_T
Z_ROOF_IN = Z_BOARD_TOP + ROOF_GAP
Z_TOP = Z_ROOF_IN + ROOF_T          # top of the lid plate
Z_W = Z_TOP + BEZEL                 # top of the walls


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


def sign(kind, cx, cz, length, thick, y_face, y_out):
    """Plus or minus made of bars, in the XZ plane, between y_face and y_out."""
    ya, yb = min(y_face, y_out), max(y_face, y_out)
    bar = box(cx - length / 2, ya, cz - thick / 2, cx + length / 2, yb, cz + thick / 2)
    if kind == "+":
        bar = bar.union(box(cx - thick / 2, ya, cz - length / 2, cx + thick / 2, yb, cz + length / 2))
    return bar


def wago_hole_xs(xmid):
    """X centres of the two wire entries of a terminal whose pole mid-point is xmid."""
    return xmid + 5.5 - WAGO_HOLE_Z[0], xmid + 5.5 - WAGO_HOLE_Z[1]


def yz_prism(yc, zc, w, h, x0, x1, r):
    """Rounded rectangle w (along Y) by h (along Z) centred at (yc, zc), extruded from x0 to x1."""
    return (cq.Workplane("YZ").workplane(offset=x0).center(yc, zc).rect(w, h)
            .extrude(x1 - x0).edges("|X").fillet(r))


def snap_frame(side, pos):
    """Rotation about Z and the plate-edge point for a snap arm."""
    return {"top": (0, (pos, PH / 2)), "bottom": (180, (pos, -PH / 2)),
            "right": (-90, (PW / 2, pos)), "left": (90, (-PW / 2, pos))}[side]


def to_world(shape, side, pos, mirror=False):
    ang, (cx, cy) = snap_frame(side, pos)
    if mirror:
        shape = shape.mirror("YZ")
    return shape.rotate((0, 0, 0), (0, 0, 1), ang).translate((cx, cy, 0))


def snap_barb_u():
    return SNAP_L / 2 - 0.5 - BARB_LEN / 2        # barb centre along the arm


def snap_local_slot():
    """Cuts that free the spring arm. Local frame: plate edge at y=0, plate at y<0."""
    along = box(-SNAP_L / 2, -SNAP_AW - SNAP_SW, Z_ROOF_IN - 1, SNAP_L / 2 + SNAP_SW, -SNAP_AW, Z_TOP + 1)
    end = box(SNAP_L / 2, -SNAP_AW - SNAP_SW, Z_ROOF_IN - 1, SNAP_L / 2 + SNAP_SW, 0.5, Z_TOP + 1)
    relief = cyl(-SNAP_L / 2, -SNAP_AW - SNAP_SW / 2, SNAP_SW + 0.6, Z_ROOF_IN - 1, Z_TOP + 1)
    return along.union(end).union(relief)


def snap_local_barb():
    u0, u1 = snap_barb_u() - BARB_LEN / 2, snap_barb_u() + BARB_LEN / 2
    z0 = Z_ROOF_IN
    pts = [(-0.6, z0), (0, z0), (BARB, z0 + 1.0), (BARB, z0 + 1.2), (0, z0 + 1.85), (-0.6, z0 + 1.85)]
    return cq.Workplane("YZ").workplane(offset=u0).polyline(pts).close().extrude(u1 - u0)


def snap_local_window():
    u = snap_barb_u()
    return box(u - SNAP_WIN_LEN / 2, 0.05, Z_ROOF_IN - 0.3, u + SNAP_WIN_LEN / 2, WALL + 1.0,
               Z_ROOF_IN + SNAP_WIN_TOP)


# --------------------------------------------------------------------- tray
def lead_in_cutter():
    """Chamfer on the inside top edge of the walls, helps the lid plate in."""
    try:
        s = (cq.Workplane("XY").workplane(offset=Z_W - LEAD_IN).sketch()
             .rect(IN_W, IN_H).vertices().fillet(IN_R).finalize()
             .extrude(LEAD_IN + 0.2, taper=-45))
        return s
    except Exception:
        return None


def tray_label_shapes(extra=0.0):
    """Lettering, signs and icons on the outside of the front and left walls, as solids.
    They run from LABEL_DEPTH_WALL inside the wall face out to `extra` mm beyond it:
    extra=0 gives the inlay part (flush with the wall), extra>0 is used to cut the recess."""
    d = LABEL_DEPTH_WALL
    h = d + extra
    y_wall, x_wall = -OUT_H / 2, -OUT_W / 2
    out = None

    def add(shape):
        nonlocal out
        out = shape if out is None else out.union(shape)

    # front wall (faces -Y): SPEAKER / POWER IN above the windows, + and - under their wire entries
    for name, cap in (("J_SPK", "SPEAKER"), ("J_PWR", "POWER IN")):
        xa, xb = WAGO_BUTTONS[name]
        h1, h2 = wago_hole_xs((xa + xb) / 2)
        pl = cq.Plane(origin=((h1 + h2) / 2, y_wall + d, LABEL_Z_FRONT), xDir=(1, 0, 0), normal=(0, -1, 0))
        add(cq.Workplane(pl).text(cap, LABEL_SIZE_FRONT, h, kind="bold", halign="center", valign="center"))
        for kind, bx in (("+", h1), ("-", h2)):
            add(sign(kind, bx, 4.6, SIGN_LEN, SIGN_T, y_wall + d, y_wall - extra))

    # left wall (faces -X): USB, then the power and WiFi icons
    def left(y, z):
        return cq.Plane(origin=(x_wall + d, y, z), xDir=(0, -1, 0), normal=(-1, 0, 0))
    add(cq.Workplane(left(USB_Y, 16.6)).text("USB", 4.5, h, kind="bold", halign="center", valign="center"))
    y, z = WALL_ICON_POWER
    add(cq.Workplane(left(y, z))
        .polyline([((px - 0.8) * BOLT_SCALE, (py - 1.2) * BOLT_SCALE) for px, py in BOLT_PTS]).close().extrude(h))
    y, z = WALL_ICON_WIFI
    pl = left(y, z)
    wifi = cq.Workplane(pl).center(0, WIFI_DOT_DY).circle(WIFI_DOT_R).extrude(h)
    wedge = (cq.Workplane(pl).polyline([(0, WIFI_DOT_DY), (-9, WIFI_DOT_DY + 9), (9, WIFI_DOT_DY + 9)])
             .close().extrude(h))
    for r_in, r_out in WIFI_RINGS:
        ring = cq.Workplane(pl).center(0, WIFI_DOT_DY).circle(r_out).circle(r_in).extrude(h)
        wifi = wifi.union(ring.intersect(wedge))
    add(wifi)
    return out


def tray_inlay():
    """Fills the wall recesses exactly, flush with the wall. Print it in a second colour."""
    return tray_label_shapes(0.0)


def build_tray():
    outer = rrect(OUT_W, OUT_H, OUT_R, 0, Z_W)
    outer = outer.faces("<Z").edges().fillet(FILLET_BOTTOM)
    outer = outer.faces(">Z").edges().fillet(FILLET_TOP)
    tray = outer.cut(rrect(IN_W, IN_H, IN_R, FLOOR, Z_W + 1))
    cutter = lead_in_cutter()
    if cutter is not None:
        tray = tray.cut(cutter)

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

    # one window per WAGO terminal in the front wall, just big enough to show the two wire entries
    y_front = -(OUT_H / 2) - 1
    for name, (xa, xb) in WAGO_BUTTONS.items():
        h1, h2 = wago_hole_xs((xa + xb) / 2)
        x0 = min(h1, h2) - WAGO_HOLE_W / 2 - WAGO_WIN_MARGIN
        x1 = max(h1, h2) + WAGO_HOLE_W / 2 + WAGO_WIN_MARGIN
        tray = tray.cut(box(x0, y_front, Z_BOARD_TOP + WAGO_HOLE_H0 - WAGO_WIN_MARGIN,
                            x1, -(IN_H / 2) + 0.5, Z_BOARD_TOP + WAGO_HOLE_H1 + WAGO_WIN_MARGIN))

    # USB-C: a pocket in the left wall that takes the plug overmould, closed off at the bottom by a thin
    # plate with a socket-sized opening. The overmould stops against the plate, the plug shell goes through.
    zc = Z_BOARD_TOP + USB_Z
    pw, ph = USB_PLUG
    collar = yz_prism(USB_Y, zc, pw + 2 * USB_PLATE_MARGIN, ph + 2 * USB_PLATE_MARGIN,
                      -OUT_W / 2 + 1.0, USB_PLATE_BACK, 2.0)
    collar = collar.intersect(box(-60, -60, Z_BOARD_TOP + 0.05, 0, 60, 60))     # clear of the board edge
    tray = tray.union(collar)
    tray = tray.cut(yz_prism(USB_Y, zc, pw, ph, -OUT_W / 2 - 1, USB_POCKET_BOTTOM, 1.5))
    tray = tray.cut(yz_prism(USB_Y, zc, USB_SOCKET[0], USB_SOCKET[1], USB_POCKET_BOTTOM - 0.5,
                             USB_PLATE_BACK + 0.5, 1.5))
    # snap windows
    for side, pos, mirror in SNAPS:
        tray = tray.cut(to_world(snap_local_window(), side, pos, mirror))

    # lettering is recessed into the walls. tray_inlay() is the matching second-colour part.
    tray = tray.cut(tray_label_shapes(1.0))
    return tray


# ---------------------------------------------------------------------- lid
def lid_engraving():
    """Everything engraved into the lid top, as one solid from LABEL_ENGRAVE deep up past the surface."""
    z_e = Z_TOP - LABEL_ENGRAVE
    shapes = []
    # + and - above each WAGO push-button window
    for name, (xa, xb) in WAGO_BUTTONS.items():
        for kind, bx in (("+", xa), ("-", xb)):
            bar = box(bx - LID_SIGN_LEN / 2, -19.4 - LID_SIGN_T / 2, z_e, bx + LID_SIGN_LEN / 2, -19.4 + LID_SIGN_T / 2, Z_TOP + 1)
            if kind == "+":
                bar = bar.union(box(bx - LID_SIGN_T / 2, -19.4 - LID_SIGN_LEN / 2, z_e, bx + LID_SIGN_T / 2, -19.4 + LID_SIGN_LEN / 2, Z_TOP + 1))
            shapes.append(bar)
    # RST and BOOT names, with an arrow pointing at the tongue
    for txt, ty in SWITCH_LABELS:
        pl = cq.Plane(origin=(SWITCH_LABEL_X, ty, z_e), xDir=(1, 0, 0), normal=(0, 0, 1))
        shapes.append(cq.Workplane(pl).text(txt, SWITCH_LABEL_SIZE, LABEL_ENGRAVE + 1, kind="bold",
                                            halign="left", valign="center"))
        shapes.append(cq.Workplane("XY").workplane(offset=z_e)
                      .polyline([(SWITCH_LABEL_X - 1.0, ty + 0.9), (SWITCH_LABEL_X - 1.0, ty - 0.9),
                                 (SWITCH_LABEL_X - 2.6, ty)]).close().extrude(LABEL_ENGRAVE + 1))
    out = shapes[0]
    for sh in shapes[1:]:
        out = out.union(sh)
    return out


def lid_inlay():
    """Solid that fills the engraving exactly (flush with the lid top). Print it in a second colour."""
    return lid_engraving().intersect(box(-60, -60, Z_TOP - LABEL_ENGRAVE, 60, 60, Z_TOP))


def build_lid():
    lid = rrect(PW, PH, PR, Z_ROOF_IN, Z_TOP).faces(">Z").edges().chamfer(LID_CHAMFER)

    # posts that press the board onto the tray posts, with a bore for the locating pins
    for x, y in HOLES:
        lid = lid.union(cyl(x, y, LID_POST_D, Z_BOARD_TOP + LID_POST_GAP, Z_ROOF_IN + 0.01))
        lid = lid.cut(cyl(x, y, LID_POST_BORE_D, Z_BOARD_TOP + LID_POST_GAP - 1,
                          Z_BOARD_TOP + LID_POST_GAP + LID_POST_BORE_H))

    # light block with a bore over each LED
    x0, y0, x1, y1 = LED_BLOCK
    lid = lid.union(box(x0, y0, Z_BOARD_TOP + 1.2, x1, y1, Z_ROOF_IN + 0.01))
    for x, y in LEDS:
        lid = lid.cut(cyl(x, y, LED_BORE_D, Z_BOARD_TOP + 0.5, Z_TOP + 1))

    # flexible RST / BOOT buttons: a thin tongue cut free of the plate, plunger underneath
    z_tongue_bot = Z_TOP - TONGUE_T
    z_plunger_bot = Z_BOARD_TOP + SWITCH_TOP + PLUNGER_GAP
    for x, y in SWITCHES:
        xr = x + TONGUE_REACH                       # root of the tongue
        xf = x - TONGUE_FREE                        # free end
        hw = TONGUE_W / 2
        # thinner part of the tongue: pocket from the underside, rounded at the free end
        lid = lid.cut(rbox(xf, y - hw, Z_ROOF_IN - 1, xr - 1.0, y + hw, z_tongue_bot, TONGUE_R))
        # slot round the tongue (open at the root), following the same rounded outline
        outer = rbox(xf - TONGUE_SLOT, y - hw - TONGUE_SLOT, Z_ROOF_IN - 1, xr, y + hw + TONGUE_SLOT,
                     Z_TOP + 1, TONGUE_R + TONGUE_SLOT)
        tongue = rbox(xf, y - hw, Z_ROOF_IN - 2, xr + 1.0, y + hw, Z_TOP + 2, TONGUE_R)
        lid = lid.cut(outer.cut(tongue))
        lid = lid.union(cyl(x, y, PLUNGER_D, z_plunger_bot, z_tongue_bot + 0.01))

    # WAGO push-button windows, centred on the real buttons
    for name, (xa, xb) in WAGO_BUTTONS.items():
        for bx in (xa, xb):
            wx, wy = WAGO_BUTTON_WIN
            cx = bx + WAGO_BTN_DX
            lid = lid.cut(box(cx - wx / 2, WAGO_BUTTON_Y - wy / 2, Z_ROOF_IN - 0.5,
                              cx + wx / 2, WAGO_BUTTON_Y + wy / 2, Z_TOP + 1))

    # pry notch in the middle of the top edge: the lid is flush, so this is where a fingernail or a
    # small screwdriver goes in to lift it
    lid = lid.cut(box(-4.0, PH / 2 - 1.6, Z_TOP - 1.4, 4.0, PH / 2 + 1.0, Z_TOP + 1))

    # vent slots over the amplifier
    for x, y in VENT_SLOTS:
        lid = lid.cut(box(x - VENT_W / 2, y - VENT_L / 2, Z_ROOF_IN - 0.5,
                          x + VENT_W / 2, y + VENT_L / 2, Z_TOP + 1))

    # engraved labels (recesses). The same shapes, as solids, are the inlay part for a second colour.
    lid = lid.cut(lid_engraving())

    # spring arms with barbs
    for side, pos, mirror in SNAPS:
        lid = lid.cut(to_world(snap_local_slot(), side, pos, mirror))
        lid = lid.union(to_world(snap_local_barb(), side, pos, mirror))
    return lid


def lid_print_orientation(lid):
    """Roof face down on the bed."""
    return lid.rotate((0, 0, 0), (1, 0, 0), 180).translate((0, 0, Z_TOP))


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
def keepout_solids():
    with open(os.path.join(HERE, "keepout.json")) as f:
        comps = json.load(f)["components"]
    solids = {}
    for name, (x0, y0, h0, x1, y1, h1) in comps.items():
        solids[name] = box(x0, y0, Z_BOARD_TOP + h0, x1, y1, Z_BOARD_TOP + h1)
    # WAGO 235-402 (see wago_solid for the axis mapping). Body 11 wide x 12.6 deep x 9.1 tall, wire face
    # flush with the board edge at Y = -31. Buttons 4.3 x 4.0, rising to 15.5 mm.
    for name, (xa, xb) in WAGO_BUTTONS.items():
        xm = (xa + xb) / 2
        solids[name + "_body"] = box(xm - 5.5, -31.0, Z_BOARD_TOP, xm + 5.5, -18.4, Z_BOARD_TOP + 9.1)
        for bx in (xa, xb):
            cx = bx + WAGO_BTN_DX
            solids[f"{name}_button_{bx}"] = box(cx - 2.15, -26.4, Z_BOARD_TOP + 9.1, cx + 2.15, -22.4, Z_BOARD_TOP + 15.5)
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


def fit_check(tray, lid):
    board = rrect(BOARD_W, BOARD_H, BOARD_R, Z_BOARD_BOT, Z_BOARD_TOP)
    for x, y in HOLES:
        board = board.cut(cyl(x, y, HOLE_D, Z_BOARD_BOT - 1, Z_BOARD_TOP + 1))
    problems = []
    v = volume(tray.intersect(lid))
    if v > 0.05:
        problems.append(("tray", "lid", round(v, 2)))
    for part_name, part in (("tray", tray), ("lid", lid)):
        v = volume(part.intersect(board))
        if v > 0.05:
            problems.append((part_name, "board", round(v, 2)))
        for name, s in keepout_solids().items():
            vol = volume(part.intersect(s))
            if vol > 0.05:
                problems.append((part_name, name, round(vol, 2)))
    return problems


# --------------------------------------------------------------------- main
def export(shape, name):
    os.makedirs(os.path.join(HERE, "stl"), exist_ok=True)
    os.makedirs(os.path.join(HERE, "step"), exist_ok=True)
    cq.exporters.export(shape, os.path.join(HERE, "stl", name + ".stl"), tolerance=0.01, angularTolerance=0.1)
    cq.exporters.export(shape, os.path.join(HERE, "step", name + ".step"))


if __name__ == "__main__":
    tray, lid = build_tray(), build_lid()
    print(f"outer {OUT_W:.1f} x {OUT_H:.1f} x {Z_W:.1f} mm (ears add {EAR_LEN:.0f} mm each side)")
    print(f"board top z={Z_BOARD_TOP:.1f}, lid plate z={Z_ROOF_IN:.1f}..{Z_TOP:.1f}, wall top z={Z_W:.1f}")
    if "--no-check" not in sys.argv:
        problems = fit_check(tray, lid)
        print("fit check:", "clear" if not problems else problems)
    export(tray, "tray")
    export(tray_inlay(), "tray_inlay")
    export(lid_print_orientation(lid), "lid_print")
    export(lid_print_orientation(lid_inlay()), "lid_print_inlay")
    export(lid, "lid_assembled")
    export(build_board_dummy(), "board_dummy")
    print("exported stl/ and step/")
