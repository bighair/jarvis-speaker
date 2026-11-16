import type { ConnectorProps } from "@tscircuit/props"
// Official WAGO STEP (CADENAS/PARTsolutions, CC BY-ND 4.0). tscircuit only
// recognises the .step extension, so this is a copy of cad/235-402_331-000.stp.
import wagoStep from "../cad/235-402_331-000.step"

/**
 * WAGO 235-402/331-000 (JLCPCB C7461083)
 * 2-pole PCB terminal strip, Push-in CAGE CLAMP with push-buttons.
 * 0.5-1.5 mm² (20-16 AWG), 17.5 A, 5 mm pitch, strip length 9-10 mm.
 *
 * Geometry verified against the WAGO datasheet (cad/235-402_331-000.pdf),
 * the WAGO STEP model and WAGO's KiCad footprint (footprint frame, mm):
 *   - Wire entries: round openings on the -Y face (y = -7.07), conductors
 *     enter parallel to the PCB. Push-buttons are on top.
 *   - Body: 11.5 W x 12.5 D x 15.5 H (datasheet). Footprint frame
 *     x -6.0..5.5, y -7.1..5.5.
 *   - Two solder pins per pole: left pole = pins 1 + 4 (x = -2.5),
 *     right pole = pins 2 + 3 (x = +2.5). Pins are 0.8 x 0.4 mm blades.
 *     WAGO drill: 1.0 +0.1 mm -> 1.05 mm finished hole, 1.7 mm pad.
 *
 * Place the origin 7.07 mm in from a board edge with pcbRotation 0 for the
 * wire openings to sit flush with the bottom (-Y) edge.
 */
export const WAGO_235_402 = (
  props: Omit<ConnectorProps, "pinLabels"> & {
    /** Net-facing name for the left pole (pins 1 + 4) */
    leftPole: string
    /** Net-facing name for the right pole (pins 2 + 3) */
    rightPole: string
  },
) => {
  const { leftPole, rightPole, ...rest } = props
  return (
    <connector
      pinLabels={{
        pin1: leftPole,
        pin4: `${leftPole}_B`,
        pin2: rightPole,
        pin3: `${rightPole}_B`,
      }}
      supplierPartNumbers={{ jlcpcb: ["C7461083"] }}
      manufacturerPartNumber="235-402/331-000"
      footprint={
        <footprint insertionDirection="from_bottom">
          <platedhole portHints={["pin1"]} pcbX="-2.5mm" pcbY="-2.5mm" shape="circle" holeDiameter="1.05mm" outerDiameter="1.7mm" />
          <platedhole portHints={["pin4"]} pcbX="-2.5mm" pcbY="2.5mm" shape="circle" holeDiameter="1.05mm" outerDiameter="1.7mm" />
          <platedhole portHints={["pin2"]} pcbX="2.5mm" pcbY="-2.5mm" shape="circle" holeDiameter="1.05mm" outerDiameter="1.7mm" />
          <platedhole portHints={["pin3"]} pcbX="2.5mm" pcbY="2.5mm" shape="circle" holeDiameter="1.05mm" outerDiameter="1.7mm" />
          {/* Body outline (visible around the part after assembly) */}
          <silkscreenpath
            strokeWidth={0.15}
            route={[
              { x: -6.05, y: -7.0 },
              { x: -6.05, y: 5.65 },
              { x: 5.65, y: 5.65 },
              { x: 5.65, y: -7.0 },
            ]}
          />
          <courtyardrect pcbX={-0.2} pcbY={-0.73} width="12.0mm" height="12.7mm" />
        </footprint>
      }
      cadModel={{
        stepUrl: wagoStep,
        // STEP frame is Y-up, wire face +X, pole row along +Z. This rotation
        // (three.js XYZ order) maps +Y -> up, +X -> -Y (wires from the bottom
        // edge) and +Z -> -X without mirroring the part.
        rotationOffset: { x: 0, y: -90, z: -90 },
        // Centre of the 4 solder pins in the STEP frame, on the board surface
        modelOriginPosition: { x: -2.5, y: 0, z: 5.5 },
      }}
      {...rest}
    />
  )
}
