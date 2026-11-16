import type { CapacitorProps } from "@tscircuit/props"

export const EEEFK1H221P = (props: Omit<CapacitorProps, "capacitance">) => {
  const { name = "C1", ...restProps } = props

  return (
    <capacitor
      name={name}
      capacitance="220uF"
      polarized
      supplierPartNumbers={{
  "jlcpcb": [
    "C178549"
  ]
}}
      manufacturerPartNumber="EEEFK1H221P"
      footprint="cap_p8.9997mm_pw4.5mm_ph1.65mm_cyw13.9997mm_cyh10.8mm"
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C178549.obj?uuid=f9399d38f4bf4dafaa6a7aeba7f82438",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C178549.step?uuid=f9399d38f4bf4dafaa6a7aeba7f82438",
        pcbRotationOffset: 180,
        modelOriginPosition: { x: 0, y: 0.000012700000070253736, z: -0.05 },
      }}
      {...restProps}
    />
  )
}