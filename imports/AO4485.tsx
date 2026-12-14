import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["S1"],
  pin2: ["S2"],
  pin3: ["S3"],
  pin4: ["G"],
  pin5: ["D4"],
  pin6: ["D3"],
  pin7: ["D2"],
  pin8: ["D1"]
} as const

// FET terminals are passive in netlist terms: no pin needs or provides a supply rail. All eight
// are used (3 source, 1 gate, 4 drain), so each must be connected.
const pinAttributes = {
  pin1: {isPassive: true, mustBeConnected: true},
  pin2: {isPassive: true, mustBeConnected: true},
  pin3: {isPassive: true, mustBeConnected: true},
  pin4: {isPassive: true, mustBeConnected: true},
  pin5: {isPassive: true, mustBeConnected: true},
  pin6: {isPassive: true, mustBeConnected: true},
  pin7: {isPassive: true, mustBeConnected: true},
  pin8: {isPassive: true, mustBeConnected: true}
} satisfies NonNullable<ChipProps["pinAttributes"]>

export const AO4485 = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      pinAttributes={pinAttributes}
      supplierPartNumbers={{
  "jlcpcb": [
    "C5183843"
  ]
}}
      manufacturerPartNumber="AO4485"
      footprint="dfn_pillpads_w7mm_pl1.52mm_pin1location(leftside,bottom)"
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C5183843.obj?uuid=3e82645c3960433b8c93cea263602b78",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C5183843.step?uuid=3e82645c3960433b8c93cea263602b78",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0.00007619999996677507, y: 0.00005080000005364127, z: 0 },
      }}
      {...props}
    />
  )
}