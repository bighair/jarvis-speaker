"""Parametric 3D-printable enclosure for the Jarvis Speaker board (first design).

Two parts:
  tray  flat base plate with four board posts, support pillars under the WAGO
        terminals and optional mounting ears. Prints plate-down, no supports.
  lid   roof, four walls and screw posts. Prints roof-down, no supports.

Board coordinates (mm): origin at the board centre, +X right, +Y up when the
board is viewed from the component side, the same as index.circuit.tsx.
Enclosure Z runs from the underside of the tray (0) up to the roof top.

Run:  python enclosure.py            builds ./stl and ./step, runs the fit check
      python enclosure.py --no-check skips the fit check
Needs:  pip install cadquery
"""
import json
import math
import os
import sys

import cadquery as cq

HERE = os.path.dirname(os.path.abspath(__file__))

# ----------------------------------------------------------------- parameters
BOARD_W, BOARD_H, BOARD_R, BOARD_T = 74.0, 62.0, 4.0, 1.6
HOLES = [(-33, 27), (33, 27), (-33, -27), (33, -27)]   # M3 mounting holes, 3.2 mm
HOLE_D = 3.2

CLEAR = 0.35          # gap between the board edge and the inside of the wall
WALL = 2.0
FLOOR = 2.4           # tray plate thickness
STANDOFF = 4.4        # board underside to tray plate (WAGO pins stick out 3.6 mm)
ROOF_GAP = 10.9       # board top to roof underside (bulk caps are 10.05 mm tall)
ROOF_T = 2.4

POST_D = 7.6          # tray posts around the mounting holes
LID_POST_D = 5.6      # lid posts. R_QG sits 3.2 mm from the bottom-right hole, so these stay slim
PILOT_D = 2.6         # tray post hole for an M3 screw (use 4.0 for heat-set inserts)
PILOT_DEPTH = 5.5
SCREW_HOLE_D = 3.4    # clearance hole in the lid posts
CSK_D = 6.2           # countersink diameter for M3 flat-head screws

# WAGO 235-402 terminals (pole centres, front face flush with the board edge)
WAGO_Y_CENTRE = -23.9
WAGO_BUTTONS = {"J_SPK": (-22.5, -17.5), "J_PWR": (10.5, 15.5)}   # button X centres
WAGO_BUTTON_Y = -25.0          # button centre along Y
WAGO_BUTTON_WIN = (5.3, 5.0)   # roof window around each push button (X, Y)
WAGO_WIRE_WIN_W = 12.6         # wire window in the front wall, per terminal
WAGO_WIRE_WIN_H = 9.8          # above the board top surface
WAGO_PILLAR_D = 2.6

# USB-C receptacle on the left edge (centre Y, height centre above the board top)
USB_Y, USB_Z = 7.0, 1.2
USB_WIN_W, USB_WIN_H = 13.0, 7.0   # room for a plug overmould

# Small holes in the roof
LEDS = [(-33.0, -16.0), (-33.0, -18.5)]        # LED_PWR, LED_WIFI (0603)
LED_BLOCK = (-35.0, -20.1, -31.0, -14.4)        # light block X0,Y0,X1,Y1
LED_BORE_D = 1.8
BUTTON_PINHOLES = [(-30.0, -4.0), (-30.0, -11.0)]   # RST, BOOT
PINHOLE_BORE_D, PINHOLE_TUBE_D = 2.4, 5.0
VENT_SLOTS = [(4.0, -6.0), (6.0, -6.0), (8.0, -6.0)]  # over the amplifier
VENT_W, VENT_L = 1.2, 8.0

EARS = True
EAR_LEN, EAR_W, EAR_HOLE_D, EAR_Y = 10.0, 12.0, 4.4, 0.0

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
Z_TOP = Z_ROOF_IN + ROOF_T


# ------------------------------------------------------------------ helpers
def rrect(w, h, r, z0, z1, cx=0.0, cy=0.0):
    return (cq.Workplane("XY").workplane(offset=z0).center(cx, cy)
            .rect(w, h).extrude(z1 - z0).edges("|Z").fillet(r))


def cyl(x, y, d, z0, z1):
    return cq.Workplane("XY").workplane(offset=z0).center(x, y).circle(d / 2).extrude(z1 - z0)


def box(x0, y0, z0, x1, y1, z1):
    return (cq.Workplane("XY").box(x1 - x0, y1 - y0, z1 - z0, centered=False)
            .translate((x0, y0, z0)))


# --------------------------------------------------------------------- tray
def build_tray():
    tray = rrect(OUT_W, OUT_H, OUT_R, 0, FLOOR)
    if EARS:
        for sx in (-1, 1):
            x_in = sx * (OUT_W / 2 - 2.0)
            x_out = sx * (OUT_W / 2 + EAR_LEN)
            ear = box(min(x_in, x_out), EAR_Y - EAR_W / 2, 0,
                      max(x_in, x_out), EAR_Y + EAR_W / 2, FLOOR)
            tray = tray.union(ear)
            hole = cyl(sx * (OUT_W / 2 + EAR_LEN - 5.0), EAR_Y, EAR_HOLE_D, -1, FLOOR + 1)
            tray = tray.cut(hole)
    for x, y in HOLES:
        tray = tray.union(cyl(x, y, POST_D, FLOOR - 0.01, Z_BOARD_BOT))
        tray = tray.cut(cyl(x, y, PILOT_D, Z_BOARD_BOT - PILOT_DEPTH, Z_BOARD_BOT + 1))
    # pillars under the WAGO terminals so pressing a button does not flex the board
    for name, (xa, xb) in WAGO_BUTTONS.items():
        tray = tray.union(cyl((xa + xb) / 2, WAGO_Y_CENTRE, WAGO_PILLAR_D, FLOOR - 0.01, Z_BOARD_BOT))
    return tray


# ---------------------------------------------------------------------- lid
def build_lid():
    outer = rrect(OUT_W, OUT_H, OUT_R, FLOOR, Z_TOP)
    cavity = rrect(IN_W, IN_H, IN_R, FLOOR - 1, Z_ROOF_IN)
    lid = outer.cut(cavity)

    # posts that clamp the board against the tray posts
    for x, y in HOLES:
        lid = lid.union(cyl(x, y, LID_POST_D, Z_BOARD_TOP, Z_ROOF_IN + 0.01))

    # light block with a bore over each LED
    x0, y0, x1, y1 = LED_BLOCK
    lid = lid.union(box(x0, y0, Z_BOARD_TOP + 1.2, x1, y1, Z_ROOF_IN + 0.01))
    for x, y in LEDS:
        lid = lid.cut(cyl(x, y, LED_BORE_D, Z_BOARD_TOP + 0.5, Z_TOP + 1))

    # pin-hole guides over RST and BOOT
    for x, y in BUTTON_PINHOLES:
        lid = lid.union(cyl(x, y, PINHOLE_TUBE_D, Z_BOARD_TOP + 2.5, Z_ROOF_IN + 0.01))
        lid = lid.cut(cyl(x, y, PINHOLE_BORE_D, Z_BOARD_TOP + 1.0, Z_TOP + 1))

    # screw holes with flat-head countersinks
    for x, y in HOLES:
        lid = lid.cut(cyl(x, y, SCREW_HOLE_D, Z_BOARD_TOP - 1, Z_TOP + 1))
        depth = (CSK_D - SCREW_HOLE_D) / 2          # 90 degree countersink
        csk = cq.Solid.makeCone(SCREW_HOLE_D / 2, CSK_D / 2 + 0.1, depth + 0.1,
                                cq.Vector(x, y, Z_TOP - depth), cq.Vector(0, 0, 1))
        lid = lid.cut(cq.Workplane("XY").add(csk))

    # WAGO terminals: push-button windows in the roof, wire windows in the front wall
    y_front = -(OUT_H / 2) - 1
    for name, (xa, xb) in WAGO_BUTTONS.items():
        for xb_ in (xa, xb):
            wx, wy = WAGO_BUTTON_WIN
            lid = lid.cut(box(xb_ - wx / 2, WAGO_BUTTON_Y - wy / 2, Z_ROOF_IN - 0.5,
                              xb_ + wx / 2, WAGO_BUTTON_Y + wy / 2, Z_TOP + 1))
        xc = (xa + xb) / 2 + 0.15
        lid = lid.cut(box(xc - WAGO_WIRE_WIN_W / 2, y_front, Z_BOARD_TOP,
                          xc + WAGO_WIRE_WIN_W / 2, -(IN_H / 2) + 0.5, Z_BOARD_TOP + WAGO_WIRE_WIN_H))

    # USB-C window in the left wall
    lid = lid.cut(box(-(OUT_W / 2) - 1, USB_Y - USB_WIN_W / 2, Z_BOARD_TOP + USB_Z - USB_WIN_H / 2,
                      -(IN_W / 2) + 0.5, USB_Y + USB_WIN_W / 2, Z_BOARD_TOP + USB_Z + USB_WIN_H / 2))

    # vent slots over the amplifier
    for x, y in VENT_SLOTS:
        lid = lid.cut(box(x - VENT_W / 2, y - VENT_L / 2, Z_ROOF_IN - 0.5,
                          x + VENT_W / 2, y + VENT_L / 2, Z_TOP + 1))
    return lid


def lid_print_orientation(lid):
    """Roof down on the bed."""
    return lid.rotate((0, 0, 0), (1, 0, 0), 180).translate((0, 0, Z_TOP))


# ---------------------------------------------------------------- fit check
def keepout_solids():
    with open(os.path.join(HERE, "keepout.json")) as f:
        comps = json.load(f)["components"]
    solids = {}
    for name, (x0, y0, h0, x1, y1, h1) in comps.items():
        solids[name] = box(x0, y0, Z_BOARD_TOP + h0, x1, y1, Z_BOARD_TOP + h1)
    # WAGO 235-402: STEP x -> board Y (front face at -31), STEP y -> height, STEP z -> board X
    for name, (xa, xb) in WAGO_BUTTONS.items():
        x0 = xa - 3.1
        solids[name + "_body"] = box(x0, -31.0, Z_BOARD_TOP, x0 + 11.0, -31.0 + 12.6, Z_BOARD_TOP + 9.1)
        for bx in (xa, xb):
            solids[f"{name}_button_{bx}"] = box(bx - 2.15, -27.0, Z_BOARD_TOP + 9.1, bx + 2.15, -23.0, Z_BOARD_TOP + 15.5)
        for px in (xa, xb):
            for py in (WAGO_Y_CENTRE - 2.5, WAGO_Y_CENTRE + 2.5):
                solids[f"{name}_pin_{px}_{py}"] = box(px - 0.6, py - 0.6, Z_BOARD_BOT - 3.6, px + 0.6, py + 0.6, Z_BOARD_BOT)
    return solids


def fit_check(tray, lid):
    board = rrect(BOARD_W, BOARD_H, BOARD_R, Z_BOARD_BOT, Z_BOARD_TOP)
    for x, y in HOLES:
        board = board.cut(cyl(x, y, HOLE_D, Z_BOARD_BOT - 1, Z_BOARD_TOP + 1))
    problems = []
    for part_name, part in (("tray", tray), ("lid", lid)):
        v = part.intersect(board).val().Volume() if part.intersect(board).vals() else 0.0
        if v > 0.05:
            problems.append((part_name, "board", round(v, 2)))
        for name, s in keepout_solids().items():
            inter = part.intersect(s)
            vol = sum(sol.Volume() for sol in inter.solids().vals()) if inter.vals() else 0.0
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
    print(f"outer {OUT_W:.1f} x {OUT_H:.1f} x {Z_TOP:.1f} mm (ears add {EAR_LEN:.0f} mm each side)")
    print(f"board top at z={Z_BOARD_TOP:.1f}, roof inside z={Z_ROOF_IN:.1f}, roof top z={Z_TOP:.1f}")
    if "--no-check" not in sys.argv:
        problems = fit_check(tray, lid)
        print("fit check:", "clear" if not problems else problems)
    export(tray, "tray")
    export(lid_print_orientation(lid), "lid_print")
    export(lid, "lid_assembled")
    print("exported stl/ and step/")
