import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["BST_A_POS"],
  pin2: ["OUT_A_POS"],
  pin3: ["PVDD1"],
  pin4: ["PVDD2"],
  pin5: ["DGND"],
  pin6: ["DVDD"],
  pin7: ["VR_DIG"],
  pin8: ["ADR"],
  pin9: ["GPIO0"],
  pin10: ["GPIO1"],
  pin11: ["GPIO2"],
  pin12: ["LRCLK"],
  pin13: ["SCLK"],
  pin14: ["SDIN"],
  pin15: ["SDA"],
  pin16: ["SCL"],
  pin17: ["N_PDN"],
  pin18: ["GVDD"],
  pin19: ["AVDD"],
  pin20: ["AGND"],
  pin21: ["PVDD3"],
  pin22: ["PVDD4"],
  pin23: ["OUT_B_POS"],
  pin24: ["BST_B_POS"],
  pin25: ["PGND1"],
  pin26: ["PGND2"],
  pin27: ["OUT_B_NEG"],
  pin28: ["BST_B_NEG"],
  pin29: ["BST_A_NEG"],
  pin30: ["OUT_A_NEG"],
  pin31: ["PGND3"],
  pin32: ["PGND4"],
  pin33: ["EP"]
} as const

const pinAttributes = {
  // Supply inputs: PVDD (24 V power stage) and DVDD (3.3 V logic). GVDD and AVDD are internal
  // regulator outputs with only a capacitor on them, so they are not marked.
  pin3: {requiresPower: true},
  pin4: {requiresPower: true},
  pin6: {requiresPower: true},
  pin21: {requiresPower: true},
  pin22: {requiresPower: true},
  pin20: {requiresGround: true},
  pin25: {requiresGround: true},
  pin26: {requiresGround: true},
  pin31: {requiresGround: true},
  pin32: {requiresGround: true}
} as const

const footprinterPinLabels = {
  ...pinLabels,
  "pin33": [...pinLabels["pin33"], "thermalpad"],
} as const

export const TAS5825MRHBR = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={footprinterPinLabels}
      pinAttributes={pinAttributes}
      supplierPartNumbers={{
  "jlcpcb": [
    "C471049"
  ]
}}
      manufacturerPartNumber="TAS5825MRHBR"
      footprint={
        <footprint>
          {/* VQFN-32 (RHB) 5x5 mm, 0.5 mm pitch: pads identical to the JLCPCB
              import (qfn32_thermalpad3.5mmx3.5mm_h5.67mm_pw0.28mm_pl0.66mm). */}
          <smtpad portHints={["pin1"]} pcbX="-2.405mm" pcbY="1.75mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin2"]} pcbX="-2.405mm" pcbY="1.25mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin3"]} pcbX="-2.405mm" pcbY="0.75mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin4"]} pcbX="-2.405mm" pcbY="0.25mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin5"]} pcbX="-2.405mm" pcbY="-0.25mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin6"]} pcbX="-2.405mm" pcbY="-0.75mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin7"]} pcbX="-2.405mm" pcbY="-1.25mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin8"]} pcbX="-2.405mm" pcbY="-1.75mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin9"]} pcbX="-1.75mm" pcbY="-2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin10"]} pcbX="-1.25mm" pcbY="-2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin11"]} pcbX="-0.75mm" pcbY="-2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin12"]} pcbX="-0.25mm" pcbY="-2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin13"]} pcbX="0.25mm" pcbY="-2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin14"]} pcbX="0.75mm" pcbY="-2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin15"]} pcbX="1.25mm" pcbY="-2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin16"]} pcbX="1.75mm" pcbY="-2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin17"]} pcbX="2.405mm" pcbY="-1.75mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin18"]} pcbX="2.405mm" pcbY="-1.25mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin19"]} pcbX="2.405mm" pcbY="-0.75mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin20"]} pcbX="2.405mm" pcbY="-0.25mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin21"]} pcbX="2.405mm" pcbY="0.25mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin22"]} pcbX="2.405mm" pcbY="0.75mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin23"]} pcbX="2.405mm" pcbY="1.25mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin24"]} pcbX="2.405mm" pcbY="1.75mm" width="0.66mm" height="0.28mm" shape="rect" />
          <smtpad portHints={["pin25"]} pcbX="1.75mm" pcbY="2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin26"]} pcbX="1.25mm" pcbY="2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin27"]} pcbX="0.75mm" pcbY="2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin28"]} pcbX="0.25mm" pcbY="2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin29"]} pcbX="-0.25mm" pcbY="2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin30"]} pcbX="-0.75mm" pcbY="2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin31"]} pcbX="-1.25mm" pcbY="2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin32"]} pcbX="-1.75mm" pcbY="2.405mm" width="0.28mm" height="0.66mm" shape="rect" />
          <smtpad portHints={["pin33"]} pcbX="0mm" pcbY="0mm" width="3.5mm" height="3.5mm" shape="rect" />
          {/* Thermal pad via array (TI: vias from the exposed pad into the GND
              planes are the main heat path). 0.3 mm drill, 1.0 mm pitch. */}
          <platedhole portHints={["pin33"]} pcbX="-1mm" pcbY="-1mm" shape="circle" holeDiameter="0.3mm" outerDiameter="0.6mm" />
          <platedhole portHints={["pin33"]} pcbX="-1mm" pcbY="0mm" shape="circle" holeDiameter="0.3mm" outerDiameter="0.6mm" />
          <platedhole portHints={["pin33"]} pcbX="-1mm" pcbY="1mm" shape="circle" holeDiameter="0.3mm" outerDiameter="0.6mm" />
          <platedhole portHints={["pin33"]} pcbX="0mm" pcbY="-1mm" shape="circle" holeDiameter="0.3mm" outerDiameter="0.6mm" />
          <platedhole portHints={["pin33"]} pcbX="0mm" pcbY="0mm" shape="circle" holeDiameter="0.3mm" outerDiameter="0.6mm" />
          <platedhole portHints={["pin33"]} pcbX="0mm" pcbY="1mm" shape="circle" holeDiameter="0.3mm" outerDiameter="0.6mm" />
          <platedhole portHints={["pin33"]} pcbX="1mm" pcbY="-1mm" shape="circle" holeDiameter="0.3mm" outerDiameter="0.6mm" />
          <platedhole portHints={["pin33"]} pcbX="1mm" pcbY="0mm" shape="circle" holeDiameter="0.3mm" outerDiameter="0.6mm" />
          <platedhole portHints={["pin33"]} pcbX="1mm" pcbY="1mm" shape="circle" holeDiameter="0.3mm" outerDiameter="0.6mm" />
          <silkscreenpath strokeWidth={0.15} route={[{ x: -3.0, y: 2.3 }, { x: -3.0, y: 3.0 }, { x: -2.3, y: 3.0 }]} />
          <silkscreenpath strokeWidth={0.15} route={[{ x: 2.3, y: 3.0 }, { x: 3.0, y: 3.0 }, { x: 3.0, y: 2.3 }]} />
          <silkscreenpath strokeWidth={0.15} route={[{ x: 3.0, y: -2.3 }, { x: 3.0, y: -3.0 }, { x: 2.3, y: -3.0 }]} />
          <silkscreenpath strokeWidth={0.15} route={[{ x: -2.3, y: -3.0 }, { x: -3.0, y: -3.0 }, { x: -3.0, y: -2.3 }]} />
          <courtyardrect pcbX={0} pcbY={0} width="6.1mm" height="6.1mm" />
        </footprint>
      }
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C471049.obj?uuid=5adfeada1ad649a799027e41dc9e81f9",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C471049.step?uuid=5adfeada1ad649a799027e41dc9e81f9",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0.000012699999956566899, y: 0, z: -0.02 },
      }}
      {...props}
    />
  )
}