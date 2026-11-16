import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["GND"],
  pin2: ["SW"],
  pin3: ["VIN"],
  pin4: ["FB"],
  pin5: ["EN"],
  pin6: ["CB"]
} as const

const pinAttributes = {
  pin1: {requiresGround: true},
  pin3: {requiresPower: true}
} as const

export const LMR51420YDDCR = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      pinAttributes={pinAttributes}
      supplierPartNumbers={{
  "jlcpcb": [
    "C5383002"
  ]
}}
      manufacturerPartNumber="LMR51420YDDCR"
      footprint="dfn6_p0.95mm_w3.3702mm_pw0.532mm_pl1.072mm_pin1location(leftside,bottom)"
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C5383002.obj?uuid=6f37130fd61d48febac97e962793fd76",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C5383002.step?uuid=6f37130fd61d48febac97e962793fd76",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0.000012699999956566899, y: -0.000012699999842880061, z: -0.75 },
      }}
      {...props}
    />
  )
}