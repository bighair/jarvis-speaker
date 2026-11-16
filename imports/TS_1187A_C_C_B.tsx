import type { PushButtonProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["A"],
  pin2: ["B"],
  pin3: ["C"],
  pin4: ["D"]
} as const

export const TS_1187A_C_C_B = (props: PushButtonProps<typeof pinLabels>) => {
  const { name = "SW1", ...restProps } = props

  return (
    <pushbutton
      name={name}
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C318889"
  ]
}}
      manufacturerPartNumber="TS-1187A-C-C-B"
      footprint={
        <footprint>
          {/* 5.1 x 5.1 mm SMD tact switch, pads identical to the JLCPCB import
              (smdpushbutton4_px6mm_py3.7mm_pw1mm_ph0.75mm). Silkscreen kept
              >=0.25 mm off copper. */}
          <smtpad portHints={["pin1"]} pcbX="-3mm" pcbY="1.85mm" width="1mm" height="0.75mm" shape="rect" />
          <smtpad portHints={["pin2"]} pcbX="3mm" pcbY="1.85mm" width="1mm" height="0.75mm" shape="rect" />
          <smtpad portHints={["pin3"]} pcbX="-3mm" pcbY="-1.85mm" width="1mm" height="0.75mm" shape="rect" />
          <smtpad portHints={["pin4"]} pcbX="3mm" pcbY="-1.85mm" width="1mm" height="0.75mm" shape="rect" />
          <silkscreenpath strokeWidth={0.15} route={[{ x: -2.2, y: 2.55 }, { x: 2.2, y: 2.55 }]} />
          <silkscreenpath strokeWidth={0.15} route={[{ x: -2.2, y: -2.55 }, { x: 2.2, y: -2.55 }]} />
          <silkscreenpath strokeWidth={0.15} route={[{ x: -2.55, y: 1.1 }, { x: -2.55, y: -1.1 }]} />
          <silkscreenpath strokeWidth={0.15} route={[{ x: 2.55, y: 1.1 }, { x: 2.55, y: -1.1 }]} />
          <silkscreencircle strokeWidth={0.15} pcbX={0} pcbY={0} radius={1.2} />
          <courtyardrect pcbX={0} pcbY={0} width="7.6mm" height="5.6mm" />
        </footprint>
      }
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C318889.obj?uuid=07b9a63b0faa4990b686cb677b303df0",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C318889.step?uuid=07b9a63b0faa4990b686cb677b303df0",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: -0.00003810000021076121, y: 0.0005507999999398994, z: -0.05 },
      }}
      {...restProps}
    />
  )
}