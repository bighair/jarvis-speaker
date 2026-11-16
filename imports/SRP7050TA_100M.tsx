import type { InductorProps } from "@tscircuit/props"

export const SRP7050TA_100M = (props: Omit<InductorProps, "inductance">) => {
  return (
    <inductor
      inductance="10uH"
      supplierPartNumbers={{
  "jlcpcb": [
    "C2041441"
  ]
}}
      manufacturerPartNumber="SRP7050TA-100M"
      footprint="smdpads2_p5.8501mm_pw2.4mm_ph4mm_cyw8.7501mm_cyh7.1mm"
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2041441.obj?uuid=2a4302b8c8a74b29b70bbab3db4fbd0e",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2041441.step?uuid=2a4302b8c8a74b29b70bbab3db4fbd0e",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: -0.000012699999956566899, y: 0, z: -2.5 },
      }}
      {...props}
    />
  )
}