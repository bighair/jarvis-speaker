import type { InductorProps } from "@tscircuit/props"

export const CKCSA4020_10uH_M = (props: Omit<InductorProps, "inductance">) => {
  return (
    <inductor
      inductance="10uH"
      supplierPartNumbers={{
  "jlcpcb": [
    "C5291941"
  ]
}}
      manufacturerPartNumber="CKCSA4020-10uH/M"
      footprint="smdpads2_p2.5999mm_pw1.5mm_ph3.7mm_cyw4.5999mm_cyh4.5mm"
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C5291941.obj?uuid=f4ebbdb07f274c208c36097fe1e6ea6a",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C5291941.step?uuid=f4ebbdb07f274c208c36097fe1e6ea6a",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0, y: 0, z: -0.01 },
      }}
      {...props}
    />
  )
}