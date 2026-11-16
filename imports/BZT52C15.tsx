import type { DiodeProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["cathode","neg"],
  pin2: ["anode","pos"]
} as const

export const BZT52C15 = (props: DiodeProps) => {
  const { name = "D1", ...restProps } = props

  return (
    <diode
      name={name}
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C2932746"
  ]
}}
      manufacturerPartNumber="BZT52C15"
      footprint="diode_p3.4699mm_pw1.1mm_ph1.2mm_rounded0_cyw5.0699mm_cyh2.1mm_cathodepin1"
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2932746.obj?uuid=1e79fe0f06154f48b034fda7c9da4e11",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2932746.step?uuid=1e79fe0f06154f48b034fda7c9da4e11",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0, y: -0.0000762000000804619, z: -0.625 },
      }}
      {...restProps}
    />
  )
}