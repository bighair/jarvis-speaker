"""Render the PNGs in ./previews from the model in enclosure.py.

Run:  uv run --python 3.12 --with cadquery --with matplotlib python previews.py
"""
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from mpl_toolkits.mplot3d.art3d import Poly3DCollection

import enclosure as e

OUT = os.path.join(e.HERE, "previews")


def tris(wp, off=(0, 0, 0)):
    out = []
    for s in wp.solids().vals():
        v, f = s.tessellate(0.05, 0.3)
        v = np.array([(p.x + off[0], p.y + off[1], p.z + off[2]) for p in v])
        out.append(v[np.array(f)])
    return np.concatenate(out)


def render(parts, name, elev, azim, size=(9, 7)):
    fig = plt.figure(figsize=size, dpi=130)
    ax = fig.add_subplot(projection="3d")
    light = np.array([0.3, -0.5, 0.8])
    light /= np.linalg.norm(light)
    pts = []
    for t, col in parts:
        n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
        n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12
        shade = 0.35 + 0.65 * np.abs(n @ light)
        fc = np.clip(np.array(matplotlib.colors.to_rgb(col))[None, :] * shade[:, None], 0, 1)
        ax.add_collection3d(Poly3DCollection(t, facecolors=fc, edgecolors="none"))
        pts.append(t.reshape(-1, 3))
    p = np.concatenate(pts)
    c, r = (p.min(0) + p.max(0)) / 2, (p.max(0) - p.min(0)).max() / 2
    ax.set_xlim(c[0] - r, c[0] + r)
    ax.set_ylim(c[1] - r, c[1] + r)
    ax.set_zlim(c[2] - r, c[2] + r)
    ax.set_box_aspect((1, 1, 1))
    ax.view_init(elev, azim)
    ax.axis("off")
    plt.savefig(os.path.join(OUT, name), bbox_inches="tight")
    plt.close()


def section_edges(ax, shape, slab, proj):
    for ed in shape.intersect(slab).edges().vals():
        q = [proj(ed.positionAt(i / 20)) for i in range(21)]
        ax.plot([a for a, b in q], [b for a, b in q], "k-", lw=0.8)


def led_section(cover):
    zb = e.Z_BOARD_TOP
    fig, axs = plt.subplots(1, 2, figsize=(12, 5.5))
    section_edges(axs[0], cover, e.box(-41, -23, zb + 1.0, -28, -11, zb + 1.02), lambda p: (p.x, p.y))
    for lx, ly in e.LEDS:
        axs[0].add_patch(plt.Rectangle((lx - 0.8, ly - 0.43), 1.6, 0.86, color="orange"))
    axs[0].set_aspect("equal")
    axs[0].set_title("plan at 1.0 mm above board (LEDs orange)")
    y = e.LEDS[0][1]
    section_edges(axs[1], cover, e.box(-41, y - 0.01, zb - 3, -28, y + 0.01, zb + 12), lambda p: (p.x, p.z - zb))
    axs[1].add_patch(plt.Rectangle((e.LEDS[0][0] - 0.8, 0), 1.6, 0.6, color="orange"))
    axs[1].plot([-41, -28], [0, 0], "g-", lw=2)
    axs[1].set_aspect("equal")
    axs[1].set_title(f"section through LED_PWR (Y {y:g}), board top = 0")
    plt.savefig(os.path.join(OUT, "led_section.png"), bbox_inches="tight", dpi=120)
    plt.close()


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    tray, cover, inlay = e.build_tray(), e.build_cover(), e.cover_inlay()
    T, C, I = tris(tray), tris(cover), tris(inlay)
    render([(T, "#555555"), (C, "#e6e6e6"), (I, "#202020")], "iso_assembled.png", 28, -60)
    render([(T, "#555555"), (tris(cover, (0, 0, 35)), "#e6e6e6"), (tris(inlay, (0, 0, 35)), "#202020")],
           "iso_exploded.png", 22, -60, (9, 9))
    render([(C, "#e6e6e6"), (I, "#202020")], "top.png", 90, -90)
    render([(C, "#e6e6e6")], "cover_underside.png", -50, -60)
    render([(T, "#555555")], "tray.png", 40, -60)
    render([(tris(e.build_board_dummy()), "#2e8b57")], "board_dummy.png", 35, -60)
    led_section(cover)
    print("rendered", ", ".join(sorted(os.listdir(OUT))))
