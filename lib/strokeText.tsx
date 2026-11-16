import * as React from "react"
import { GLYPHS, GLYPH_ADVANCE } from "./glyphs"

type Pt = { x: number; y: number }

/** Chain consecutive glyph segments that share an end point into polylines */
function polylines(text: string, size: number): Pt[][] {
  const lines: Pt[][] = []
  for (let i = 0; i < text.length; i++) {
    const segs = GLYPHS[text[i]]
    if (!segs) continue
    const ox = i * GLYPH_ADVANCE * size
    let cur: Pt[] | null = null
    for (const [x1, y1, x2, y2] of segs) {
      const a = { x: ox + x1 * size, y: y1 * size }
      const b = { x: ox + x2 * size, y: y2 * size }
      const last = cur && cur[cur.length - 1]
      if (cur && last && Math.abs(last.x - a.x) < 1e-6 && Math.abs(last.y - a.y) < 1e-6) {
        cur.push(b)
      } else {
        cur = [a, b]
        lines.push(cur)
      }
    }
  }
  return lines
}

/** Ink bounding box of a label (before rotation / placement), centred on 0,0 */
export function strokeTextGeometry(text: string, size: number) {
  const lines = polylines(text, size)
  const all = lines.flat()
  const x0 = Math.min(...all.map((p) => p.x)), x1 = Math.max(...all.map((p) => p.x))
  const y0 = Math.min(...all.map((p) => p.y)), y1 = Math.max(...all.map((p) => p.y))
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  return {
    lines: lines.map((l) => l.map((p) => ({ x: p.x - cx, y: p.y - cy }))),
    width: x1 - x0,
    height: y1 - y0,
  }
}

/**
 * Silkscreen text drawn as stroked paths. `size` is the font size in mm
 * (about 0.69 x size = cap height; every character advances 0.692 x size).
 * The label is centred on x,y. `rot` is counter-clockwise degrees (0/90/180/270).
 * Bottom-layer labels are mirrored so they read correctly from the bottom side.
 */
export const StrokeText = ({
  t, x, y, size = 1.45, rot = 0, layer = "top", sw = 0.16,
}: {
  t: string; x: number; y: number; size?: number; rot?: number
  layer?: "top" | "bottom"; sw?: number
}) => {
  const g = strokeTextGeometry(t, size)
  const a = (rot * Math.PI) / 180
  const c = Math.cos(a), s = Math.sin(a)
  const mirror = layer === "bottom" ? -1 : 1
  return (
    <>
      {g.lines.map((line, i) => (
        <React.Fragment key={i}>
          <silkscreenpath
            layer={layer}
            strokeWidth={sw}
            route={line.map((p) => ({
              x: +(x + mirror * (p.x * c - p.y * s)).toFixed(4),
              y: +(y + (p.x * s + p.y * c)).toFixed(4),
            }))}
          />
        </React.Fragment>
      ))}
    </>
  )
}
