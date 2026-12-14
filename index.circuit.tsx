import * as React from "react"

// Real footprints + 3D models imported from JLCPCB/EasyEDA via `tsci import`
import { WAGO_235_402 } from "./imports/WAGO_235_402"
import { ESP32_S3_WROOM_1_N16R8 } from "./imports/ESP32_S3_WROOM_1_N16R8"
import { TAS5825MRHBR } from "./imports/TAS5825MRHBR"
import { LMR51420YDDCR } from "./imports/LMR51420YDDCR"
import { TYPE_C_31_M_12 } from "./imports/TYPE_C_31_M_12"
import { SRP7050TA_100M } from "./imports/SRP7050TA_100M"
import { CKCSA4020_10uH_M } from "./imports/CKCSA4020_10uH_M"
import { EEEFK1H221P } from "./imports/EEEFK1H221P"
import { TS_1187A_C_C_B } from "./imports/TS_1187A_C_C_B"
import { AO4485 } from "./imports/AO4485"
import { BZT52C15 } from "./imports/BZT52C15"
import { BLM41PG600SN1L } from "./imports/BLM41PG600SN1L"
import { USBLC6_2SC6 } from "./imports/USBLC6_2SC6"
import { StrokeText } from "./lib/strokeText"
import { SystemDiagram } from "./lib/systemDiagram"

/** Do-not-fit option footprints: placed on the PCB, excluded from assembly */
const DNP = { doNotPlace: true } as any

/** Trace widths. Amp pins are 0.28 mm QFN pads at 0.5 mm pitch, so pin
 *  traces stay at 0.25 mm and the current is carried by the PVDD / switch-node
 *  / speaker copper pours. Everything else carrying power is 1 mm. */
const W_POWER = "1mm"
const W_PIN = "0.25mm"

/**
 * Smart speaker adapter: 24V DC in -> ESP32-S3 (ESPHome + Sendspin) -> TAS5825M
 * mono PBTL Class-D amp -> passive speaker. One board per speaker.
 *
 * Schematic is split into three sheets (Power, ESP32, Amplifier), each with
 * functional sections. Inter-sheet signals use named nets.
 */

/** Silkscreen helpers for polarity / orientation legends (board coordinates, mm) */
/** Cathode bar: solid vertical bar just outside the cathode pad (drawn clear of
 *  the copper). The stock SMA/SMB footprint outline is a bracket closed on the
 *  ANODE side, so this bar is the definitive cathode mark. */
const CathodeBar = ({ x, y, len = 2 }: { x: number; y: number; len?: number }) => (
  <silkscreenline x1={x} y1={y - len / 2} x2={x} y2={y + len / 2} strokeWidth={0.3} />
)
/** Pin-1 dot */
const Pin1Dot = ({ x, y }: { x: number; y: number }) => (
  <silkscreencircle pcbX={x} pcbY={y} radius={0.3} />
)

/** Solder mask / silkscreen colour. Only affects previews: the Gerbers are the
 *  same for every colour, which is picked on the JLCPCB order form. The
 *  colours/ folder has one preview file per JLCPCB colour. */
export type BoardColours = { solderMaskColor?: string; silkscreenColor?: string }
export default function SmartSpeakerBoard({ solderMaskColor = "green", silkscreenColor = "white" }: BoardColours = {}) {
  return (
    <board
      solderMaskColor={solderMaskColor}
      silkscreenColor={silkscreenColor}
      width="74mm"
      height="62mm"
      borderRadius="4mm"
      layers={4}
      autorouter="auto"
      routeRemaining={true}
      // 0.6/0.3 mm vias carry ~1.5 A each (the default 0.3/0.2 carried <1 A)
      pcbStyle={{ viaPadDiameter: "0.6mm", viaHoleDiameter: "0.3mm" }}
      partsEngine={{ findPart: async () => ({}) }}
    >
      {/* =====================================================================
          MECHANICAL M3 MOUNTING HOLES (non-plated, isolated)
         ===================================================================== */}
      {/* Isolated on purpose: in PBTL neither speaker wire is ground, so a
          grounded screw into a metal cabinet part could short an amp output.
          Also keeps copper away from the ESP32 antenna (top-right hole). */}
      <hole name="MH_TL" diameter="3.2mm" pcbX={-33} pcbY={27} />
      <hole name="MH_TR" diameter="3.2mm" pcbX={33} pcbY={27} />
      <hole name="MH_BL" diameter="3.2mm" pcbX={-33} pcbY={-27} />
      <hole name="MH_BR" diameter="3.2mm" pcbX={33} pcbY={-27} />

      {/* Assembly fiducials */}
      <fiducial name="FID1" padDiameter="1mm" soldermaskPullback="1mm" pcbX={-26} pcbY={29} />
      <fiducial name="FID2" padDiameter="1mm" soldermaskPullback="1mm" pcbX={29} pcbY={-29.3} />
      <fiducial name="FID3" padDiameter="1mm" soldermaskPullback="1mm" pcbX={-2} pcbY={-29.5} />

      {/* =====================================================================
          SHEET 1: POWER
         ===================================================================== */}
      <schematicsheet name="Power" displayName="Power: 24V Input & 3.3V Buck">
        {/* Group keeps manual schX/schY placement (sheets auto-pack otherwise) */}
        {/* Refdes hidden on silkscreen (too dense to sit clear of pads); human-readable
            labels are drawn in LEGENDS. Refdes stay in BOM / pick-and-place data. */}
        <group name="power_sheet" pcbStyle={{ silkscreenTextVisibility: "hidden" }}>
        <schematicsection name="input" displayName="24V Input & Protection" />
        <schematicsection name="vsense" displayName="Supply Monitor" />
        <schematicsection name="buck" displayName="3.3V Buck (LMR51420)" />

        {/* ---------- 24V Input & Protection ---------- */}
        {/* WAGO 235-402 push-button terminal, 0.5-1.5 mm². Wires enter from the
            bottom board edge. Left pole = +24V, right pole = GND. */}
        <WAGO_235_402
          name="J_PWR"
          leftPole="V24"
          rightPole="GND"
          pcbX={13}
          pcbY={-23.9}
          schX={-12}
          schY={5}
          schSectionName="input"
        />
        {/* Resettable PTC: 1.5 A hold / 3 A trip, 33 V. Rides through hot-plug
            inrush into the bulk caps and resets after a fault is removed. */}
        <fuse
          name="F1"
          currentRating="1.5A"
          voltageRating="33V"
          manufacturerPartNumber="1812L150/33GR"
          supplierPartNumbers={{ jlcpcb: ["C18198333"] }}
          footprint="smdpads2_p3.7069mm_pw1.4067mm_ph3.4992mm_cyw5.6136mm_cyh3.9992mm"
          cadModel={{
            objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C18198333.obj?uuid=f8be6105a8d64dcca382e4bf731dc2b6",
            stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C18198333.step?uuid=f8be6105a8d64dcca382e4bf731dc2b6",
            modelOriginPosition: { x: 0, y: 0, z: 0 },
          }}
          pcbX={22.8}
          pcbY={-16.1}
          schX={-9}
          schY={6}
          schSectionName="input"
        />
        {/* Reverse-polarity protection: high-side P-MOSFET (40 V, 12 mOhm).
            Drain = supply side, source = load side, gate pulled to GND; the
            15 V zener clamps Vgs. Reversed input leaves the FET and its body
            diode both blocking. */}
        <AO4485
          name="Q_REV"
          pcbX={23}
          pcbY={-21.9}
          schX={-6.5}
          schY={6}
          schSectionName="input"
        />
        <BZT52C15
          name="D_ZG"
          pcbX={29.5}
          pcbY={-23}
          schX={-5.5}
          schY={3.5}
          schRotation={90}
          schSectionName="input"
        />
        <resistor
          name="R_QG"
          resistance="47k"
          footprint="0603"
          manufacturerPartNumber="AC0603FR-0747KL" supplierPartNumbers={{ jlcpcb: ["C111134"] }}
          pcbX={29}
          pcbY={-26.6}
          schX={-7.5}
          schY={3.5}
          schRotation={90}
          schSectionName="input"
        />
        <diode
          name="D_TVS"
          footprint="smb"
          manufacturerPartNumber="SMBJ24A" supplierPartNumbers={{ jlcpcb: ["C87268"] }}
          pcbX={23.5}
          pcbY={-28}
          schX={-3.5}
          schY={4}
          schRotation={90}
          schSectionName="input"
        />
        {/* Ferrite after the TVS keeps Class-D switching noise off the supply
            cable. Murata BLM41PG600SN1L: 6 A, 9 mOhm, 60 ohm @ 100 MHz. */}
        <BLM41PG600SN1L
          name="FB1"
          {...({
            pinLabels: { pin1: "IN", pin2: "OUT" },
            pinAttributes: { IN: { requiresPower: true }, OUT: { providesPower: true } },
          } as any)}
          pcbX={30.5}
          pcbY={-19.5}
          schX={-1.5}
          schY={6}
          schSectionName="input"
        />

        {/* ---------- Supply Monitor (100k / 10k -> ESP32 GPIO4 ADC) ---------- */}
        <resistor
          name="R_VSENSE_TOP"
          resistance="100k"
          footprint="0603"
          manufacturerPartNumber="RS-03K1003FT" supplierPartNumbers={{ jlcpcb: ["C115320"] }}
          pcbX={1.5}
          pcbY={25.5}
          schX={6}
          schY={6}
          schRotation={270}
          schSectionName="vsense"
        />
        <resistor
          name="R_VSENSE_BOT"
          resistance="10k"
          footprint="0603"
          manufacturerPartNumber="AC0603FR-0710KL" supplierPartNumbers={{ jlcpcb: ["C116677"] }}
          pcbX={1.5}
          pcbY={22.5}
          schX={6}
          schY={3}
          schRotation={90}
          schSectionName="vsense"
        />
        <capacitor
          name="C_VSENSE"
          capacitance="100nF"
          footprint="0603"
          manufacturerPartNumber="CL10B104JB8NNNC" supplierPartNumbers={{ jlcpcb: ["C24452"] }}
          pcbX={1.5}
          pcbY={19.5}
          schX={8}
          schY={3}
          schRotation={90}
          schSectionName="vsense"
        />

        {/* ---------- 3.3V Buck ---------- */}
        <diode
          name="D_PROT"
          footprint="sma"
          manufacturerPartNumber="SS34" supplierPartNumbers={{ jlcpcb: ["C908680"] }}
          pcbX={-10.5}
          pcbY={25.5}
          schX={-12}
          schY={-2}
          schSectionName="buck"
        />
        <diode
          name="D_USB"
          footprint="sma"
          manufacturerPartNumber="SS34" supplierPartNumbers={{ jlcpcb: ["C908680"] }}
          pcbX={-22.5}
          pcbY={13.5}
          schX={-12}
          schY={-5}
          schSectionName="buck"
        />
        {/* Input caps sit at the VIN/GND pins to keep the switching loop small.
            10 uF 50 V X7R derates to ~3-4 uF at 24 V; the 100 nF covers HF. */}
        <capacitor
          name="C_BUCK_IN"
          capacitance="10uF"
          footprint="1206"
          manufacturerPartNumber="1206B106K500NT"
          supplierPartNumbers={{ jlcpcb: ["C303950"] }}
          pcbX={-15.5}
          pcbY={12.4} pcbRotation={90}
          schX={-9}
          schY={-5}
          schRotation={270}
          schSectionName="buck"
        />
        <capacitor
          name="C_BUCK_HF"
          capacitance="100nF"
          footprint="0603"
          manufacturerPartNumber="CL10B104JB8NNNC" supplierPartNumbers={{ jlcpcb: ["C24452"] }}
          pcbX={-9.5}
          pcbY={10.9} pcbRotation={270}
          schX={-10.5}
          schY={-5}
          schRotation={270}
          schSectionName="buck"
        />
        <resistor
          name="R_BUCK_EN"
          resistance="100k"
          footprint="0603"
          manufacturerPartNumber="RS-03K1003FT" supplierPartNumbers={{ jlcpcb: ["C115320"] }}
          pcbX={-6}
          pcbY={17}
          schX={-7}
          schY={-2}
          schRotation={270}
          schSectionName="buck"
        />
        {/* LMR51420YDDCR (JLCPCB C5383002), SOT-23-6 / DDC package. The earlier
            LMR51420XFDDCR is not stocked. PFM vs forced-PWM variant not yet confirmed. */}
        <LMR51420YDDCR
          name="U_BUCK"
          manufacturerPartNumber="LMR51420YDDCR"
          supplierPartNumbers={{ jlcpcb: ["C5383002"] }}
          pcbX={-12}
          pcbY={13}
          schX={-3}
          schY={-4}
          schSectionName="buck"
        />
        <capacitor
          name="C_BST"
          capacitance="100nF"
          footprint="0603"
          manufacturerPartNumber="CL10B104JB8NNNC" supplierPartNumbers={{ jlcpcb: ["C24452"] }}
          pcbX={-12.5}
          pcbY={16.3}
          pcbRotation={0}
          schX={0.5}
          schY={-1.5}
          schSectionName="buck"
        />
        {/* 10 uH 4x4 mm shielded, 2 A rated (JLCPCB stocked). Ripple at
            24 V -> 3.3 V, 1.1 MHz is ~0.26 A p-p. */}
        <CKCSA4020_10uH_M
          name="L_BUCK"
          pcbX={-12}
          pcbY={7.1} pcbRotation={270}
          schX={3}
          schY={-3.5}
          schSectionName="buck"
        />
        <resistor
          name="R_FB_TOP"
          resistance="100k"
          footprint="0603"
          manufacturerPartNumber="RS-03K1003FT" supplierPartNumbers={{ jlcpcb: ["C115320"] }}
          pcbX={-6}
          pcbY={11}
          schX={5.5}
          schY={-5}
          schRotation={270}
          schSectionName="buck"
        />
        {/* Optional feed-forward cap across R_FB_TOP (DNP). Fit only if load
            transients need it; value per the LMR51420 datasheet (~22-100 pF). */}
        <capacitor
          name="C_FF"
          capacitance="47pF"
          footprint="0603"
          manufacturerPartNumber="CL10C470JB8NNNC"
          {...DNP}
          pcbX={-2.6}
          pcbY={11}
          schX={7}
          schY={-6.5}
          schRotation={270}
          schSectionName="buck"
        />
        <resistor
          name="R_FB_BOT"
          resistance="22.1k"
          footprint="0603"
          manufacturerPartNumber="RC0603FR-0722K1L" supplierPartNumbers={{ jlcpcb: ["C137768"] }}
          pcbX={-6}
          pcbY={14}
          schX={5.5}
          schY={-8}
          schRotation={90}
          schSectionName="buck"
        />
        <capacitor
          name="C_BUCK_OUT1"
          capacitance="22uF"
          footprint="0805"
          manufacturerPartNumber="CL21A226MOQNNNE" supplierPartNumbers={{ jlcpcb: ["C98190"] }}
          pcbX={-6}
          pcbY={8}
          schX={7.5}
          schY={-5}
          schRotation={270}
          schSectionName="buck"
        />
        <capacitor
          name="C_BUCK_OUT2"
          capacitance="22uF"
          footprint="0805"
          manufacturerPartNumber="CL21A226MOQNNNE" supplierPartNumbers={{ jlcpcb: ["C98190"] }}
          pcbX={-6}
          pcbY={4.5}
          schX={9.5}
          schY={-5}
          schRotation={270}
          schSectionName="buck"
        />
        {/* Power LED runs from the 24 V rail (~1 mA) so it shows "24 V present",
            not just "3.3 V present" (which USB alone also gives). */}
        <resistor
          name="R_LED_PWR"
          resistance="22k"
          footprint="0603"
          manufacturerPartNumber="RC0603FR-0722KL" supplierPartNumbers={{ jlcpcb: ["C114065"] }}
          pcbX={-28}
          pcbY={-16}
          pcbRotation={180}
          schX={11}
          schY={-4}
          schRotation={270}
          schSectionName="buck"
        />
        <led
          name="LED_PWR"
          color="green"
          footprint="0603"
          manufacturerPartNumber="SZYY0603G" supplierPartNumbers={{ jlcpcb: ["C434420"] }}
          pcbX={-33}
          pcbY={-16}
          schX={11}
          schY={-7}
          schRotation={270}
          schSectionName="buck"
        />
        </group>
      </schematicsheet>

      {/* =====================================================================
          SHEET 2: ESP32-S3 MCU, USB-C & USER INTERFACE
         ===================================================================== */}
      <schematicsheet name="ESP32" displayName="ESP32-S3: MCU, USB-C & UI">
        {/* Group keeps manual schX/schY placement (sheets auto-pack otherwise) */}
        {/* Refdes hidden on silkscreen (too dense to sit clear of pads); human-readable
            labels are drawn in LEGENDS. Refdes stay in BOM / pick-and-place data. */}
        <group name="esp32_sheet" pcbStyle={{ silkscreenTextVisibility: "hidden" }}>
        <schematicsection name="mcu" displayName="ESP32-S3-WROOM-1-N16R8" />
        <schematicsection name="usb" displayName="USB-C (Flashing / 5V)" />
        <schematicsection name="reset" displayName="Reset (EN)" />
        {/* Tactile switches are wired on diagonal pads (A=signal, D=GND) so the
            contact is correct whichever pad pairs are bridged inside the part. */}
        <schematictext text="SW_RST: A=EN, D=GND (diagonal)" schX={-9} schY={0.3} fontSize={0.18} />
        <schematictext text="SW_BOOT: A=IO0, D=GND (diagonal)" schX={12} schY={0.3} fontSize={0.18} />
        <schematicsection name="boot" displayName="Boot & Status LED" />

        {/* ---------- MCU ---------- */}
        <ESP32_S3_WROOM_1_N16R8
          name="U_ESP32"
          pcbX={16}
          pcbY={13.5}
          schX={2}
          schY={0}
          schSectionName="mcu"
          noConnect={[
            "IO6", "IO7", "IO3", "IO46",
            "IO10", "IO11", "IO12", "IO13", "IO47", "IO48",
            "IO45", "IO35", "IO36", "IO37", "IO38", "IO39", "IO40", "IO41",
            "IO42", "IO2", "IO1",
          ]}
        />
        <capacitor
          name="C_ESP_DEC1"
          capacitance="22uF"
          footprint="0805"
          manufacturerPartNumber="CL21A226MOQNNNE" supplierPartNumbers={{ jlcpcb: ["C98190"] }}
          pcbX={1.5}
          pcbY={16}
          schX={-3.5}
          schY={5}
          schRotation={270}
          schSectionName="mcu"
        />
        <capacitor
          name="C_ESP_DEC2"
          capacitance="100nF"
          footprint="0603"
          manufacturerPartNumber="CL10B104JB8NNNC" supplierPartNumbers={{ jlcpcb: ["C24452"] }}
          pcbX={1.5}
          pcbY={12.5}
          schX={-1.5}
          schY={5}
          schRotation={270}
          schSectionName="mcu"
        />

        {/* ---------- USB-C ---------- */}
        {/* Rotated -90 deg so the receptacle mouth faces the left board edge */}
        <TYPE_C_31_M_12
          name="J_USB"
          pcbX={-31.2}
          pcbY={7}
          pcbRotation={-90}
          schX={-12}
          schY={-6.5}
          schSectionName="usb"
        />
        <resistor name="R_CC1" resistance="5.1k" footprint="0603" manufacturerPartNumber="RC0603FR-075K1L" supplierPartNumbers={{ jlcpcb: ["C105580"] }} pcbX={-22.5} pcbY={4} schX={-8.5} schY={-9.5} schRotation={90} schSectionName="usb" />
        <resistor name="R_CC2" resistance="5.1k" footprint="0603" manufacturerPartNumber="RC0603FR-075K1L" supplierPartNumbers={{ jlcpcb: ["C105580"] }} pcbX={-22.5} pcbY={1} schX={-6.5} schY={-9.5} schRotation={90} schSectionName="usb" />
        <resistor name="R_USBDM" resistance="22" footprint="0603" manufacturerPartNumber="FRC0603F22R0TS" supplierPartNumbers={{ jlcpcb: ["C2930077"] }} pcbX={-21.5} pcbY={10} pcbRotation={180} schX={-7} schY={-4.5} schSectionName="usb" />
        <resistor name="R_USBDP" resistance="22" footprint="0603" manufacturerPartNumber="FRC0603F22R0TS" supplierPartNumbers={{ jlcpcb: ["C2930077"] }} pcbX={-21.5} pcbY={7} pcbRotation={180} schX={-7} schY={-6.5} schSectionName="usb" />
        {/* USB ESD: USBLC6-2SC6 between the connector and the series resistors.
            pin1/6 = I/O1 (D+), pin3/4 = I/O2 (D-), pin5 = VBUS, pin2 = GND */}
        <USBLC6_2SC6
          name="U_ESD"
          {...({ pinLabels: { pin1: "IO1_A", pin2: "GND", pin3: "IO2_A", pin4: "IO2_B", pin5: "VBUS", pin6: "IO1_B" } } as any)}
          pcbX={-25.9}
          pcbY={8}
          schX={-10}
          schY={-8.5}
          schSectionName="usb"
        />

        {/* ---------- Bring-up test points ----------
            Power (top, bottom centre), UART (top, beside the ESP32 UART pins),
            I2S/I2C/FAULT (bottom side, under the amp->ESP32 digital channel). */}
        <schematicsection name="test" displayName="Test Points & UART" />
        {[
          ["TP_24V", -6.5, -21, "top"], ["TP_3V3", -4, -21, "top"], ["TP_GND1", -1.5, -21, "top"],
          ["TP_TX", 28.5, 12, "top"], ["TP_RX", 31, 12, "top"], ["TP_GND2", 33.5, 12, "top"],
          ["TP_BCLK", 10.4, -2, "bottom"], ["TP_LRCK", 12.4, -2, "bottom"], ["TP_DOUT", 10.4, -4.5, "bottom"],
          ["TP_SDA", 12.4, -4.5, "bottom"], ["TP_SCL", 10.4, -7, "bottom"], ["TP_FLT", 12.4, -7, "bottom"],
        ].map(([n, x, y, layer], i) => (
          <testpoint
            key={n as string}
            name={n as string}
            footprintVariant="pad"
            doNotPlace
            padShape="circle"
            padDiameter="1.2mm"
            pcbX={x as number}
            pcbY={y as number}
            layer={layer as "top" | "bottom"}
            schX={-14 + (i % 6) * 2.6}
            schY={-11.5 - Math.floor(i / 6) * 1.4}
            schSectionName="test"
          />
        ))}

        {/* ---------- Reset / Boot / LED ---------- */}
        <resistor
          name="R_EN"
          resistance="10k"
          footprint="0603"
          manufacturerPartNumber="AC0603FR-0710KL" supplierPartNumbers={{ jlcpcb: ["C116677"] }}
          pcbX={1.5}
          pcbY={9.5}
          schX={-12}
          schY={5}
          schRotation={270}
          schSectionName="reset"
        />
        <capacitor
          name="C_EN"
          capacitance="1uF"
          footprint="0603"
          manufacturerPartNumber="GRM188R71E105KA12D" supplierPartNumbers={{ jlcpcb: ["C86020"] }}
          pcbX={1.5}
          pcbY={6.5}
          schX={-12}
          schY={1.5}
          schRotation={90}
          schSectionName="reset"
        />
        <TS_1187A_C_C_B
          name="SW_RST"
          manufacturerPartNumber="TS-1187A-C-C-B"
          supplierPartNumbers={{ jlcpcb: ["C318889"] }}
          noConnect={["B", "C"]}
          pcbX={-30}
          pcbY={-4}
          schX={-9}
          schY={1.5}
          schSectionName="reset"
        />
        <resistor
          name="R_BOOT"
          resistance="10k"
          footprint="0603"
          manufacturerPartNumber="AC0603FR-0710KL" supplierPartNumbers={{ jlcpcb: ["C116677"] }}
          pcbX={1.5}
          pcbY={3.5}
          schX={9}
          schY={5}
          schRotation={270}
          schSectionName="boot"
        />
        <TS_1187A_C_C_B
          name="SW_BOOT"
          manufacturerPartNumber="TS-1187A-C-C-B"
          supplierPartNumbers={{ jlcpcb: ["C318889"] }}
          noConnect={["B", "C"]}
          pcbX={-30}
          pcbY={-11}
          schX={12}
          schY={1.5}
          schSectionName="boot"
        />
        <resistor
          name="R_LED_WIFI"
          resistance="330"
          footprint="0603"
          manufacturerPartNumber="RS-03K3300FT" supplierPartNumbers={{ jlcpcb: ["C125768"] }}
          pcbX={-28}
          pcbY={-18.5}
          pcbRotation={180}
          schX={9}
          schY={-3}
          schSectionName="boot"
        />
        <led
          name="LED_WIFI"
          color="blue"
          footprint="0603"
          manufacturerPartNumber="XL-1608UBC-06A" supplierPartNumbers={{ jlcpcb: ["C7371904"] }}
          pcbX={-33}
          pcbY={-18.5}
          schX={12}
          schY={-4.5}
          schRotation={270}
          schSectionName="boot"
        />
        </group>
      </schematicsheet>

      {/* =====================================================================
          SHEET 3: TAS5825M AMPLIFIER & SPEAKER OUTPUT
         ===================================================================== */}
      <schematicsheet name="Amplifier" displayName="TAS5825M Amp & Speaker Output">
        {/* Group keeps manual schX/schY placement (sheets auto-pack otherwise) */}
        {/* Refdes hidden on silkscreen (too dense to sit clear of pads); human-readable
            labels are drawn in LEGENDS. Refdes stay in BOM / pick-and-place data. */}
        <group name="amp_sheet" pcbStyle={{ silkscreenTextVisibility: "hidden" }}>
        <schematicsection name="pvdd" displayName="PVDD Decoupling" />
        <schematicsection name="amp" displayName="TAS5825M (Mono PBTL)" />
        <schematicsection name="output" displayName="LC Filter & Speaker Output" />

        {/* ---------- PVDD decoupling ---------- */}
        {/* Bulk electrolytics moved next to the amp (TI 10.1.3: >22 uF low-ESR
            bulk, plus 1 uF/0.1 uF as close as possible to each PVDD pair). */}
        <EEEFK1H221P
          name="C_PVDD_BULK1"
          supplierPartNumbers={{ jlcpcb: ["C178549"] }}
          pcbX={18.6}
          pcbY={-6}
          pcbRotation={90}
          schX={-13}
          schY={5}
          schRotation={270}
          schSectionName="pvdd"
        />
        <EEEFK1H221P
          name="C_PVDD_BULK2"
          supplierPartNumbers={{ jlcpcb: ["C178549"] }}
          pcbX={31.2}
          pcbY={-6.5}
          pcbRotation={90}
          schX={-11}
          schY={5}
          schRotation={270}
          schSectionName="pvdd"
        />
        {/* Top PVDD pair (pins 21/22) */}
        <capacitor name="C_PVDD_T100N" capacitance="100nF" footprint="0603" manufacturerPartNumber="CL10B104JB8NNNC" supplierPartNumbers={{ jlcpcb: ["C24452"] }} pcbX={5.4} pcbY={-1.1} pcbRotation={90} schX={-9} schY={5} schRotation={270} schSectionName="pvdd" />
        <capacitor name="C_PVDD_T10U" capacitance="10uF" footprint="1206" manufacturerPartNumber="1206B106K500NT" supplierPartNumbers={{ jlcpcb: ["C303950"] }} pcbX={6} pcbY={1.7} schX={-7.5} schY={5} schRotation={270} schSectionName="pvdd" />
        {/* Bottom PVDD pair (pins 3/4) */}
        <capacitor name="C_PVDD_B100N" capacitance="100nF" footprint="0603" manufacturerPartNumber="CL10B104JB8NNNC" supplierPartNumbers={{ jlcpcb: ["C24452"] }} pcbX={5.4} pcbY={-10.9} pcbRotation={270} schX={-6} schY={5} schRotation={270} schSectionName="pvdd" />
        <capacitor name="C_PVDD_B10U" capacitance="10uF" footprint="1206" manufacturerPartNumber="1206B106K500NT" supplierPartNumbers={{ jlcpcb: ["C303950"] }} pcbX={4.2} pcbY={-13.6} schX={-4.5} schY={5} schRotation={270} schSectionName="pvdd" />

        {/* ---------- Amplifier ---------- */}
        {/* Rotated 90 deg so both PBTL output corners face the LC filter (left)
            and the digital side faces the ESP32 (right/up). */}
        <TAS5825MRHBR
          name="U_AMP"
          pcbX={6}
          pcbY={-6}
          pcbRotation={90}
          schX={0}
          schY={-2}
          schSectionName="amp"
          noConnect={["GPIO1", "GPIO2"]}
        />
        {/* DVDD: 100 nF at the pin + 4.7 uF (TI reference) */}
        <capacitor name="C_DVDD" capacitance="100nF" footprint="0603" manufacturerPartNumber="CL10B104JB8NNNC" supplierPartNumbers={{ jlcpcb: ["C24452"] }} pcbX={6.95} pcbY={-10.6} pcbRotation={270} schX={-9} schY={-4} schRotation={270} schSectionName="amp" />
        <capacitor name="C_DVDD2" capacitance="4.7uF" footprint="0603" manufacturerPartNumber="CL10A475KO8NNNC" supplierPartNumbers={{ jlcpcb: ["C19666"] }} pcbX={8} pcbY={-12.9} schX={-10.5} schY={-4} schRotation={270} schSectionName="amp" />
        <capacitor name="C_VRDIG" capacitance="1uF" footprint="0603" manufacturerPartNumber="GRM188R71E105KA12D" supplierPartNumbers={{ jlcpcb: ["C86020"] }} pcbX={8.5} pcbY={-10.6} pcbRotation={270} schX={-7.5} schY={-4} schRotation={270} schSectionName="amp" />
        {/* ADR 0 ohm to GND -> I2C address 0x4C (datasheet Table 9-5), the
            ESPHome tas58xx default */}
        <resistor name="R_ADR" resistance="0" footprint="0603" manufacturerPartNumber="RC0603JR-070RL" supplierPartNumbers={{ jlcpcb: ["C95177"] }} pcbX={10.6} pcbY={-11.2} pcbRotation={270} schX={-6} schY={-4} schRotation={90} schSectionName="amp" />
        <capacitor name="C_AVDD" capacitance="1uF" footprint="0603" manufacturerPartNumber="GRM188R71E105KA12D" supplierPartNumbers={{ jlcpcb: ["C86020"] }} pcbX={6.95} pcbY={-1.4} pcbRotation={90} schX={-9} schY={-8} schRotation={90} schSectionName="amp" />
        <capacitor name="C_GVDD" capacitance="1uF" footprint="0603" manufacturerPartNumber="GRM188R71E105KA12D" supplierPartNumbers={{ jlcpcb: ["C86020"] }} pcbX={8.5} pcbY={-1.4} pcbRotation={90} schX={-7.5} schY={-8} schRotation={90} schSectionName="amp" />
        <resistor name="R_PDN_PD" resistance="10k" footprint="0603" manufacturerPartNumber="AC0603FR-0710KL" supplierPartNumbers={{ jlcpcb: ["C116677"] }} pcbX={19.9} pcbY={2.4} pcbRotation={0} schX={-6} schY={-8} schRotation={90} schSectionName="amp" />
        <resistor name="R_FAULT_PU" resistance="10k" footprint="0603" manufacturerPartNumber="AC0603FR-0710KL" supplierPartNumbers={{ jlcpcb: ["C116677"] }} pcbX={16.8} pcbY={2.4} pcbRotation={0} schX={-12.5} schY={-1} schRotation={270} schSectionName="amp" />
        <resistor name="R_I2C_SDA" resistance="4.7k" footprint="0603" manufacturerPartNumber="RS-03K4701FT" supplierPartNumbers={{ jlcpcb: ["C116693"] }} pcbX={13.7} pcbY={2.4} pcbRotation={0} schX={-10.5} schY={-1} schRotation={270} schSectionName="amp" />
        <resistor name="R_I2C_SCL" resistance="4.7k" footprint="0603" manufacturerPartNumber="RS-03K4701FT" supplierPartNumbers={{ jlcpcb: ["C116693"] }} pcbX={10.6} pcbY={2.4} pcbRotation={0} schX={-8.5} schY={-1} schRotation={270} schSectionName="amp" />
        {/* Bootstrap caps 0.47 uF (datasheet 10.1.2), tight to BST/OUT pins */}
        <capacitor name="C_BSTA_P" capacitance="470nF" footprint="0603" manufacturerPartNumber="CL10B474KO8NNNC" supplierPartNumbers={{ jlcpcb: ["C105526"] }} pcbX={2.2} pcbY={-10.6} schX={5} schY={2} schSectionName="amp" />
        <capacitor name="C_BSTA_N" capacitance="470nF" footprint="0603" manufacturerPartNumber="CL10B474KO8NNNC" supplierPartNumbers={{ jlcpcb: ["C105526"] }} pcbX={1.9} pcbY={-7.5} pcbRotation={90} schX={5} schY={0.5} schSectionName="amp" />
        <capacitor name="C_BSTB_N" capacitance="470nF" footprint="0603" manufacturerPartNumber="CL10B474KO8NNNC" supplierPartNumbers={{ jlcpcb: ["C105526"] }} pcbX={1.9} pcbY={-4.4} pcbRotation={90} schX={5} schY={-4} schSectionName="amp" />
        <capacitor name="C_BSTB_P" capacitance="470nF" footprint="0603" manufacturerPartNumber="CL10B474KO8NNNC" supplierPartNumbers={{ jlcpcb: ["C105526"] }} pcbX={2.2} pcbY={-1.4} schX={5} schY={-5.5} schSectionName="amp" />

        {/* ---------- LC Filter & Speaker Output ---------- */}
        {/* Upper inductor = SPK- (fed from the top-left output corner), lower =
            SPK+ (bottom-left corner), matching the rotated amp. */}
        <SRP7050TA_100M name="L_SPK_N" pcbX={-7.5} pcbY={-2.5} pcbRotation={180} schX={8.5} schY={-5} schSectionName="output" />
        <SRP7050TA_100M name="L_SPK_P" pcbX={-7.5} pcbY={-10.5} pcbRotation={180} schX={8.5} schY={1} schSectionName="output" />
        {/* 100V 1206 X7R filter capacitors */}
        <capacitor name="C_SPK_N" capacitance="680nF" footprint="1206" manufacturerPartNumber="1206B684K101CT" supplierPartNumbers={{ jlcpcb: ["C2976457"] }} pcbX={-17.5} pcbY={0.5} pcbRotation={90} schX={10.5} schY={-7} schRotation={90} schSectionName="output" />
        <capacitor name="C_SPK_P" capacitance="680nF" footprint="1206" manufacturerPartNumber="1206B684K101CT" supplierPartNumbers={{ jlcpcb: ["C2976457"] }} pcbX={-17.5} pcbY={-10.5} schX={10.5} schY={-1} schRotation={90} schSectionName="output" />
        {/* Optional RC snubbers on each switching node (DNP), for EMI tuning */}
        <capacitor name="C_SNB_N" capacitance="1nF" footprint="0603" manufacturerPartNumber="CL10B102KB8NNNC" {...DNP} pcbX={-1.2} pcbY={-0.3} pcbRotation={90} schX={12} schY={-9.5} schRotation={90} schSectionName="output" />
        <resistor name="R_SNB_N" resistance="3.3" footprint="0603" manufacturerPartNumber="RC0603FR-073R3L" {...DNP} pcbX={-1.2} pcbY={2.7} pcbRotation={90} schX={12} schY={-11.5} schRotation={90} schSectionName="output" />
        <capacitor name="C_SNB_P" capacitance="1nF" footprint="0603" manufacturerPartNumber="CL10B102KB8NNNC" {...DNP} pcbX={-1.2} pcbY={-12.6} pcbRotation={270} schX={13.5} schY={-9.5} schRotation={90} schSectionName="output" />
        <resistor name="R_SNB_P" resistance="3.3" footprint="0603" manufacturerPartNumber="RC0603FR-073R3L" {...DNP} pcbX={-1.2} pcbY={-15.6} pcbRotation={270} schX={13.5} schY={-11.5} schRotation={90} schSectionName="output" />
        {/* Speaker DC detect -> ESP32 IO5 (ADC1). With the amp off its outputs
            float, so any DC here means a supply is wired to the speaker
            terminal: firmware must not enable the amp. 24 V -> ~2.0 V. */}
        <resistor name="R_DET_P" resistance="100k" footprint="0603" manufacturerPartNumber="RS-03K1003FT" supplierPartNumbers={{ jlcpcb: ["C115320"] }} pcbX={-13.2} pcbY={-15.6} schX={13.6} schY={-6} schRotation={90} schSectionName="output" />
        <resistor name="R_DET_N" resistance="100k" footprint="0603" manufacturerPartNumber="RS-03K1003FT" supplierPartNumbers={{ jlcpcb: ["C115320"] }} pcbX={-10.1} pcbY={-15.6} schX={15.1} schY={-6} schRotation={90} schSectionName="output" />
        <resistor name="R_DET_B" resistance="10k" footprint="0603" manufacturerPartNumber="AC0603FR-0710KL" supplierPartNumbers={{ jlcpcb: ["C116677"] }} pcbX={-7} pcbY={-15.6} schX={13.6} schY={-9} schRotation={90} schSectionName="output" />
        <capacitor name="C_DET" capacitance="100nF" footprint="0603" manufacturerPartNumber="CL10B104JB8NNNC" supplierPartNumbers={{ jlcpcb: ["C24452"] }} pcbX={-3.9} pcbY={-15.6} schX={15.1} schY={-9} schRotation={90} schSectionName="output" />
        {/* WAGO 235-402 speaker terminal at the bottom-left edge. Left pole = SPK+. */}
        <WAGO_235_402
          name="J_SPK"
          leftPole="SPK_POS"
          rightPole="SPK_NEG"
          pcbX={-20}
          pcbY={-23.9}
          schX={13}
          schY={-2}
          schSectionName="output"
        />
        </group>
      </schematicsheet>

      {/* =====================================================================
          CONNECTIVITY
         ===================================================================== */}
      {/* ---------- 24V input: J_PWR -> F1 (PTC) -> Q_REV (rev. polarity) -> PVDD_IN (TVS) -> FB1 -> PVDD_24V ---------- */}
      <trace name="T_24V_IN1" from=".J_PWR > .V24" to="net.V24_RAW" thickness={W_POWER} />
      <trace name="T_24V_IN2" from=".J_PWR > .V24_B" to="net.V24_RAW" thickness={W_POWER} />
      <trace name="T_24V_IN3" from=".F1 > .pin1" to="net.V24_RAW" thickness={W_POWER} />
      <trace name="T_24V_FUSED" from=".F1 > .pin2" to="net.V24_FUSED" thickness={W_POWER} />
      <trace name="T_QREV_D1" from=".Q_REV > .D1" to="net.V24_FUSED" thickness={W_POWER} />
      <trace name="T_QREV_D2" from=".Q_REV > .D2" to="net.V24_FUSED" thickness={W_POWER} />
      <trace name="T_QREV_D3" from=".Q_REV > .D3" to="net.V24_FUSED" thickness={W_POWER} />
      <trace name="T_QREV_D4" from=".Q_REV > .D4" to="net.V24_FUSED" thickness={W_POWER} />
      <trace name="T_QREV_S1" from=".Q_REV > .S1" to="net.PVDD_IN" thickness={W_POWER} />
      <trace name="T_QREV_S2" from=".Q_REV > .S2" to="net.PVDD_IN" thickness={W_POWER} />
      <trace name="T_QREV_S3" from=".Q_REV > .S3" to="net.PVDD_IN" thickness={W_POWER} />
      <trace name="T_QREV_G" from=".Q_REV > .G" to="net.Q_GATE" />
      <trace name="T_QREV_ZK" from=".D_ZG > .cathode" to="net.PVDD_IN" />
      <trace name="T_QREV_ZA" from=".D_ZG > .anode" to="net.Q_GATE" />
      <trace name="T_QREV_RG1" from=".R_QG > .pin1" to="net.Q_GATE" />
      <trace name="T_QREV_RG2" from=".R_QG > .pin2" to="net.GND" />
      <trace name="T_PVDD_TVS" from=".D_TVS > .cathode" to="net.PVDD_IN" thickness={W_POWER} />
      <trace name="T_PVDD_FB_IN" from=".FB1 > .IN" to="net.PVDD_IN" thickness={W_POWER} />
      <trace name="T_PVDD_FB_OUT" from=".FB1 > .OUT" to="net.PVDD_24V" thickness={W_POWER} />

      {/* ---------- PVDD distribution ---------- */}
      <trace name="T_PVDD_B1" from=".C_PVDD_BULK1 > .pos" to="net.PVDD_24V" thickness={W_POWER} />
      <trace name="T_PVDD_B2" from=".C_PVDD_BULK2 > .pos" to="net.PVDD_24V" thickness={W_POWER} />
      <trace name="T_PVDD_T10U" from=".C_PVDD_T10U > .pos" to="net.PVDD_24V" thickness={W_POWER} />
      <trace name="T_PVDD_B10U" from=".C_PVDD_B10U > .pos" to="net.PVDD_24V" thickness={W_POWER} />
      <trace name="T_PVDD_T100N" from=".C_PVDD_T100N > .pos" to="net.PVDD_24V" thickness={W_PIN} />
      <trace name="T_PVDD_B100N" from=".C_PVDD_B100N > .pos" to="net.PVDD_24V" thickness={W_PIN} />
      <trace name="T_PVDD_AMP1" from=".U_AMP > .PVDD1" to="net.PVDD_24V" thickness={W_PIN} />
      <trace name="T_PVDD_AMP2" from=".U_AMP > .PVDD2" to="net.PVDD_24V" thickness={W_PIN} />
      <trace name="T_PVDD_AMP3" from=".U_AMP > .PVDD3" to="net.PVDD_24V" thickness={W_PIN} />
      <trace name="T_PVDD_AMP4" from=".U_AMP > .PVDD4" to="net.PVDD_24V" thickness={W_PIN} />
      <trace name="T_PVDD_DPROT" from=".D_PROT > .anode" to="net.PVDD_24V" />
      <trace name="T_PVDD_LED" from=".R_LED_PWR > .pin1" to="net.PVDD_24V" />

      {/* ---------- Supply monitor ---------- */}
      <trace name="T_VSENSE_IN" from=".R_VSENSE_TOP > .pin1" to="net.PVDD_24V" />
      <trace name="T_VSENSE_MID1" from=".R_VSENSE_TOP > .pin2" to="net.PVDD_ADC" />
      <trace name="T_VSENSE_MID2" from=".R_VSENSE_BOT > .pin1" to="net.PVDD_ADC" />
      <trace name="T_VSENSE_CAP" from=".C_VSENSE > .pos" to="net.PVDD_ADC" />
      <trace name="T_VSENSE_ESP" from=".U_ESP32 > .IO4" to="net.PVDD_ADC" />

      {/* ---------- USB 5V OR-ing & buck ---------- */}
      <trace name="T_VBUS_1" from=".J_USB > .VBUS1" to="net.VBUS_5V" />
      <trace name="T_VBUS_2" from=".J_USB > .VBUS2" to="net.VBUS_5V" />
      <trace name="T_VBUS_3" from=".D_USB > .anode" to="net.VBUS_5V" />
      <trace name="T_VBUS_ESD" from=".U_ESD > .VBUS" to="net.VBUS_5V" />
      <trace name="T_OR_24V" from=".D_PROT > .cathode" to="net.V_BUCK_IN" />
      <trace name="T_OR_USB" from=".D_USB > .cathode" to="net.V_BUCK_IN" />
      <trace name="T_BUCK_CIN" from=".C_BUCK_IN > .pos" to="net.V_BUCK_IN" />
      <trace name="T_BUCK_CHF" from=".C_BUCK_HF > .pos" to="net.V_BUCK_IN" />
      <trace name="T_BUCK_VIN" from=".U_BUCK > .VIN" to="net.V_BUCK_IN" />
      <trace name="T_BUCK_REN1" from=".R_BUCK_EN > .pin1" to="net.V_BUCK_IN" />
      <trace name="T_BUCK_REN2" from=".R_BUCK_EN > .pin2" to=".U_BUCK > .EN" />
      <trace name="T_BUCK_CB1" from=".U_BUCK > .CB" to=".C_BST > .pos" />
      <trace name="T_BUCK_SW1" from=".U_BUCK > .SW" to="net.BUCK_SW" thickness="0.5mm" />
      <trace name="T_BUCK_SW2" from=".L_BUCK > .pin1" to="net.BUCK_SW" thickness="0.5mm" />
      <trace name="T_BUCK_SW3" from=".C_BST > .neg" to="net.BUCK_SW" />
      <trace name="T_FB_1" from=".R_FB_TOP > .pin2" to="net.BUCK_FB" />
      <trace name="T_FB_2" from=".R_FB_BOT > .pin1" to="net.BUCK_FB" />
      <trace name="T_FB_3" from=".U_BUCK > .FB" to="net.BUCK_FB" />
      <trace name="T_FB_FF1" from=".C_FF > .pos" to="net.V3P3" />
      <trace name="T_FB_FF2" from=".C_FF > .neg" to="net.BUCK_FB" />

      {/* ---------- 3.3V rail ---------- */}
      <trace name="T_3V3_L" from=".L_BUCK > .pin2" to="net.V3P3" thickness="0.5mm" />
      <trace name="T_3V3_COUT1" from=".C_BUCK_OUT1 > .pos" to="net.V3P3" thickness="0.5mm" />
      <trace name="T_3V3_COUT2" from=".C_BUCK_OUT2 > .pos" to="net.V3P3" thickness="0.5mm" />
      <trace name="T_3V3_FBTOP" from=".R_FB_TOP > .pin1" to="net.V3P3" />
      <trace name="T_3V3_PWRLED2" from=".R_LED_PWR > .pin2" to=".LED_PWR > .anode" />
      <trace name="T_3V3_ESP" from=".U_ESP32 > .pin2" to="net.V3P3" thickness="0.5mm" />
      <trace name="T_3V3_DEC1" from=".C_ESP_DEC1 > .pos" to="net.V3P3" />
      <trace name="T_3V3_DEC2" from=".C_ESP_DEC2 > .pos" to="net.V3P3" />
      <trace name="T_3V3_REN" from=".R_EN > .pin1" to="net.V3P3" />
      <trace name="T_3V3_RBOOT" from=".R_BOOT > .pin1" to="net.V3P3" />
      <trace name="T_3V3_AMPDVDD" from=".U_AMP > .DVDD" to="net.V3P3" />
      <trace name="T_3V3_CDVDD" from=".C_DVDD > .pos" to="net.V3P3" />
      <trace name="T_3V3_CDVDD2" from=".C_DVDD2 > .pos" to="net.V3P3" />
      <trace name="T_3V3_RSDA" from=".R_I2C_SDA > .pin1" to="net.V3P3" />
      <trace name="T_3V3_RSCL" from=".R_I2C_SCL > .pin1" to="net.V3P3" />
      <trace name="T_3V3_RFLT" from=".R_FAULT_PU > .pin1" to="net.V3P3" />

      {/* ---------- ESP32 reset / boot / LED / UART ---------- */}
      <trace name="T_EN_1" from=".R_EN > .pin2" to="net.ESP_EN" />
      <trace name="T_EN_2" from=".U_ESP32 > .EN" to="net.ESP_EN" />
      <trace name="T_EN_3" from=".C_EN > .pos" to="net.ESP_EN" />
      <trace name="T_EN_4" from=".SW_RST > .A" to="net.ESP_EN" />
      <trace name="T_BOOT_1" from=".R_BOOT > .pin2" to="net.ESP_BOOT" />
      <trace name="T_BOOT_2" from=".U_ESP32 > .IO0" to="net.ESP_BOOT" />
      <trace name="T_BOOT_3" from=".SW_BOOT > .A" to="net.ESP_BOOT" />
      <trace name="T_WIFI_LED1" from=".U_ESP32 > .IO21" to="net.STATUS_LED" />
      <trace name="T_WIFI_LED2" from=".R_LED_WIFI > .pin1" to="net.STATUS_LED" />
      <trace name="T_WIFI_LED3" from=".R_LED_WIFI > .pin2" to=".LED_WIFI > .anode" />
      <trace name="T_UART_TX" from=".U_ESP32 > .TXD0" to=".TP_TX > .pin1" />
      <trace name="T_UART_RX" from=".U_ESP32 > .RXD0" to=".TP_RX > .pin1" />

      {/* ---------- USB data (both plug orientations) + ESD ---------- */}
      <trace name="T_USB_DM1" from=".U_ESP32 > .IO19" to="net.ESP_USB_DM" />
      <trace name="T_USB_DM2" from=".R_USBDM > .pin1" to="net.ESP_USB_DM" />
      <trace name="T_USB_DM3" from=".R_USBDM > .pin2" to="net.USB_DM" />
      <trace name="T_USB_DM4" from=".J_USB > .DN1" to="net.USB_DM" />
      <trace name="T_USB_DM5" from=".J_USB > .DN2" to="net.USB_DM" />
      <trace name="T_USB_DM6" from=".U_ESD > .IO2_A" to="net.USB_DM" />
      <trace name="T_USB_DM7" from=".U_ESD > .IO2_B" to="net.USB_DM" />
      <trace name="T_USB_DP1" from=".U_ESP32 > .IO20" to="net.ESP_USB_DP" />
      <trace name="T_USB_DP2" from=".R_USBDP > .pin1" to="net.ESP_USB_DP" />
      <trace name="T_USB_DP3" from=".R_USBDP > .pin2" to="net.USB_DP" />
      <trace name="T_USB_DP4" from=".J_USB > .DP1" to="net.USB_DP" />
      <trace name="T_USB_DP5" from=".J_USB > .DP2" to="net.USB_DP" />
      <trace name="T_USB_DP6" from=".U_ESD > .IO1_A" to="net.USB_DP" />
      <trace name="T_USB_DP7" from=".U_ESD > .IO1_B" to="net.USB_DP" />
      <trace name="T_USB_CC1" from=".J_USB > .CC1" to=".R_CC1 > .pin1" />
      <trace name="T_USB_CC2" from=".J_USB > .CC2" to=".R_CC2 > .pin1" />

      {/* ---------- I2S / I2C / control: ESP32 <-> TAS5825M ---------- */}
      <trace name="T_I2S_BCK1" from=".U_ESP32 > .IO14" to="net.I2S_BCLK" />
      <trace name="T_I2S_BCK2" from=".U_AMP > .SCLK" to="net.I2S_BCLK" />
      <trace name="T_I2S_LRCK1" from=".U_ESP32 > .IO15" to="net.I2S_LRCLK" />
      <trace name="T_I2S_LRCK2" from=".U_AMP > .LRCLK" to="net.I2S_LRCLK" />
      <trace name="T_I2S_DIN1" from=".U_ESP32 > .IO16" to="net.I2S_DOUT" />
      <trace name="T_I2S_DIN2" from=".U_AMP > .SDIN" to="net.I2S_DOUT" />
      <trace name="T_AMP_PDN1" from=".U_ESP32 > .IO17" to="net.TAS_PDN" />
      <trace name="T_AMP_PDN2" from=".U_AMP > .N_PDN" to="net.TAS_PDN" />
      <trace name="T_AMP_PDN3" from=".R_PDN_PD > .pin1" to="net.TAS_PDN" />
      <trace name="T_AMP_FLT1" from=".U_ESP32 > .IO18" to="net.TAS_FAULT" />
      <trace name="T_AMP_FLT2" from=".U_AMP > .GPIO0" to="net.TAS_FAULT" />
      <trace name="T_AMP_FLT3" from=".R_FAULT_PU > .pin2" to="net.TAS_FAULT" />
      <trace name="T_I2C_SDA1" from=".U_ESP32 > .IO8" to="net.I2C_SDA" />
      <trace name="T_I2C_SDA2" from=".U_AMP > .SDA" to="net.I2C_SDA" />
      <trace name="T_I2C_SDA3" from=".R_I2C_SDA > .pin2" to="net.I2C_SDA" />
      <trace name="T_I2C_SCL1" from=".U_ESP32 > .IO9" to="net.I2C_SCL" />
      <trace name="T_I2C_SCL2" from=".U_AMP > .SCL" to="net.I2C_SCL" />
      <trace name="T_I2C_SCL3" from=".R_I2C_SCL > .pin2" to="net.I2C_SCL" />

      {/* ---------- TAS5825M support ---------- */}
      <trace name="T_TAS_ADR" from=".U_AMP > .ADR" to=".R_ADR > .pin1" />
      <trace name="T_TAS_VRDIG1" from=".U_AMP > .VR_DIG" to="net.TAS_VRDIG" />
      <trace name="T_TAS_VRDIG2" from=".C_VRDIG > .pos" to="net.TAS_VRDIG" />
      <trace name="T_TAS_GVDD1" from=".U_AMP > .GVDD" to="net.TAS_GVDD" />
      <trace name="T_TAS_GVDD2" from=".C_GVDD > .pos" to="net.TAS_GVDD" />
      <trace name="T_TAS_AVDD1" from=".U_AMP > .AVDD" to="net.TAS_AVDD" />
      <trace name="T_TAS_AVDD2" from=".C_AVDD > .pos" to="net.TAS_AVDD" />
      {/* Bootstraps: channel A caps return to the SPK+ switch node, B to SPK- */}
      <trace name="T_BSTA_P1" from=".U_AMP > .BST_A_POS" to=".C_BSTA_P > .pos" />
      <trace name="T_BSTA_P2" from=".C_BSTA_P > .neg" to="net.PBTL_SW_P" />
      <trace name="T_BSTA_N1" from=".U_AMP > .BST_A_NEG" to=".C_BSTA_N > .pos" />
      <trace name="T_BSTA_N2" from=".C_BSTA_N > .neg" to="net.PBTL_SW_P" />
      <trace name="T_BSTB_P1" from=".U_AMP > .BST_B_POS" to=".C_BSTB_P > .pos" />
      <trace name="T_BSTB_P2" from=".C_BSTB_P > .neg" to="net.PBTL_SW_N" />
      <trace name="T_BSTB_N1" from=".U_AMP > .BST_B_NEG" to=".C_BSTB_N > .pos" />
      <trace name="T_BSTB_N2" from=".C_BSTB_N > .neg" to="net.PBTL_SW_N" />

      {/* ---------- PBTL outputs (datasheet 10.2.5): A+ with A- -> SPK+, B- with B+ -> SPK- ---------- */}
      <trace name="T_PBTL_AP" from=".U_AMP > .OUT_A_POS" to="net.PBTL_SW_P" thickness={W_PIN} />
      <trace name="T_PBTL_AN" from=".U_AMP > .OUT_A_NEG" to="net.PBTL_SW_P" thickness={W_PIN} />
      <trace name="T_PBTL_LP" from=".L_SPK_P > .pin1" to="net.PBTL_SW_P" thickness={W_POWER} />
      <trace name="T_PBTL_BP" from=".U_AMP > .OUT_B_POS" to="net.PBTL_SW_N" thickness={W_PIN} />
      <trace name="T_PBTL_BN" from=".U_AMP > .OUT_B_NEG" to="net.PBTL_SW_N" thickness={W_PIN} />
      <trace name="T_PBTL_LN" from=".L_SPK_N > .pin1" to="net.PBTL_SW_N" thickness={W_POWER} />
      <trace name="T_SNB_P1" from=".C_SNB_P > .pos" to="net.PBTL_SW_P" />
      <trace name="T_SNB_P2" from=".C_SNB_P > .neg" to=".R_SNB_P > .pin1" />
      <trace name="T_SNB_N1" from=".C_SNB_N > .pos" to="net.PBTL_SW_N" />
      <trace name="T_SNB_N2" from=".C_SNB_N > .neg" to=".R_SNB_N > .pin1" />
      <trace name="T_SPK_POS1" from=".L_SPK_P > .pin2" to="net.SPK_OUT_P" thickness={W_POWER} />
      <trace name="T_SPK_POS2" from=".C_SPK_P > .pos" to="net.SPK_OUT_P" />
      <trace name="T_SPK_POS3" from=".J_SPK > .SPK_POS" to="net.SPK_OUT_P" thickness={W_POWER} />
      <trace name="T_SPK_POS4" from=".J_SPK > .SPK_POS_B" to="net.SPK_OUT_P" thickness={W_POWER} />
      <trace name="T_SPK_NEG1" from=".L_SPK_N > .pin2" to="net.SPK_OUT_N" thickness={W_POWER} />
      <trace name="T_SPK_NEG2" from=".C_SPK_N > .pos" to="net.SPK_OUT_N" />
      <trace name="T_SPK_NEG3" from=".J_SPK > .SPK_NEG" to="net.SPK_OUT_N" thickness={W_POWER} />
      <trace name="T_SPK_NEG4" from=".J_SPK > .SPK_NEG_B" to="net.SPK_OUT_N" thickness={W_POWER} />

      {/* ---------- Speaker DC detect -> IO5 ---------- */}
      <trace name="T_DET_P" from=".R_DET_P > .pin1" to="net.SPK_OUT_P" />
      <trace name="T_DET_N" from=".R_DET_N > .pin1" to="net.SPK_OUT_N" />
      <trace name="T_DET_1" from=".R_DET_P > .pin2" to="net.SPK_DET" />
      <trace name="T_DET_2" from=".R_DET_N > .pin2" to="net.SPK_DET" />
      <trace name="T_DET_3" from=".R_DET_B > .pin1" to="net.SPK_DET" />
      <trace name="T_DET_4" from=".C_DET > .pos" to="net.SPK_DET" />
      <trace name="T_DET_ESP" from=".U_ESP32 > .IO5" to="net.SPK_DET" />

      {/* ---------- Test points ---------- */}
      <trace name="T_TP_24V" from=".TP_24V > .pin1" to="net.PVDD_24V" />
      <trace name="T_TP_3V3" from=".TP_3V3 > .pin1" to="net.V3P3" />
      <trace name="T_TP_GND1" from=".TP_GND1 > .pin1" to="net.GND" />
      <trace name="T_TP_GND2" from=".TP_GND2 > .pin1" to="net.GND" />
      <trace name="T_TP_BCLK" from=".TP_BCLK > .pin1" to="net.I2S_BCLK" />
      <trace name="T_TP_LRCK" from=".TP_LRCK > .pin1" to="net.I2S_LRCLK" />
      <trace name="T_TP_DOUT" from=".TP_DOUT > .pin1" to="net.I2S_DOUT" />
      <trace name="T_TP_SDA" from=".TP_SDA > .pin1" to="net.I2C_SDA" />
      <trace name="T_TP_SCL" from=".TP_SCL > .pin1" to="net.I2C_SCL" />
      <trace name="T_TP_FLT" from=".TP_FLT > .pin1" to="net.TAS_FAULT" />

      {/* ---------- Ground ---------- */}
      <trace name="T_GND_PWR1" from=".J_PWR > .GND" to="net.GND" thickness={W_POWER} />
      <trace name="T_GND_PWR2" from=".J_PWR > .GND_B" to="net.GND" thickness={W_POWER} />
      <trace name="T_GND_TVS" from=".D_TVS > .anode" to="net.GND" thickness={W_POWER} />
      <trace name="T_GND_VS1" from=".R_VSENSE_BOT > .pin2" to="net.GND" />
      <trace name="T_GND_VS2" from=".C_VSENSE > .neg" to="net.GND" />
      <trace name="T_GND_BIN" from=".C_BUCK_IN > .neg" to="net.GND" />
      <trace name="T_GND_BHF" from=".C_BUCK_HF > .neg" to="net.GND" />
      <trace name="T_GND_BUCK" from=".U_BUCK > .GND" to="net.GND" />
      <trace name="T_GND_FB" from=".R_FB_BOT > .pin2" to="net.GND" />
      <trace name="T_GND_BO1" from=".C_BUCK_OUT1 > .neg" to="net.GND" />
      <trace name="T_GND_BO2" from=".C_BUCK_OUT2 > .neg" to="net.GND" />
      <trace name="T_GND_LPWR" from=".LED_PWR > .cathode" to="net.GND" />
      <trace name="T_GND_ESP1" from=".U_ESP32 > .GND1" to="net.GND" />
      <trace name="T_GND_ESP2" from=".U_ESP32 > .GND2" to="net.GND" />
      <trace name="T_GND_ESP3" from=".U_ESP32 > .GND3" to="net.GND" />
      <trace name="T_GND_DEC1" from=".C_ESP_DEC1 > .neg" to="net.GND" />
      <trace name="T_GND_DEC2" from=".C_ESP_DEC2 > .neg" to="net.GND" />
      <trace name="T_GND_CEN" from=".C_EN > .neg" to="net.GND" />
      <trace name="T_GND_RST2" from=".SW_RST > .D" to="net.GND" />
      <trace name="T_GND_BOOT2" from=".SW_BOOT > .D" to="net.GND" />
      <trace name="T_GND_LWIFI" from=".LED_WIFI > .cathode" to="net.GND" />
      <trace name="T_GND_CC1" from=".R_CC1 > .pin2" to="net.GND" />
      <trace name="T_GND_CC2" from=".R_CC2 > .pin2" to="net.GND" />
      <trace name="T_GND_USB1" from=".J_USB > .GND1" to="net.GND" />
      <trace name="T_GND_USB2" from=".J_USB > .GND2" to="net.GND" />
      <trace name="T_GND_USBS1" from=".J_USB > .EH1" to="net.GND" />
      <trace name="T_GND_USBS2" from=".J_USB > .EH2" to="net.GND" />
      <trace name="T_GND_USBS3" from=".J_USB > .EH3" to="net.GND" />
      <trace name="T_GND_USBS4" from=".J_USB > .EH4" to="net.GND" />
      <trace name="T_GND_ESD" from=".U_ESD > .GND" to="net.GND" />
      <trace name="T_GND_B1" from=".C_PVDD_BULK1 > .neg" to="net.GND" thickness={W_POWER} />
      <trace name="T_GND_B2" from=".C_PVDD_BULK2 > .neg" to="net.GND" thickness={W_POWER} />
      <trace name="T_GND_T10U" from=".C_PVDD_T10U > .neg" to="net.GND" thickness={W_POWER} />
      <trace name="T_GND_B10U" from=".C_PVDD_B10U > .neg" to="net.GND" thickness={W_POWER} />
      <trace name="T_GND_T100N" from=".C_PVDD_T100N > .neg" to="net.GND" />
      <trace name="T_GND_B100N" from=".C_PVDD_B100N > .neg" to="net.GND" />
      <trace name="T_GND_PDN" from=".R_PDN_PD > .pin2" to="net.GND" />
      <trace name="T_GND_ADR" from=".R_ADR > .pin2" to="net.GND" />
      <trace name="T_GND_DVDD" from=".C_DVDD > .neg" to="net.GND" />
      <trace name="T_GND_DVDD2" from=".C_DVDD2 > .neg" to="net.GND" />
      <trace name="T_GND_VRDIG" from=".C_VRDIG > .neg" to="net.GND" />
      <trace name="T_GND_GVDD" from=".C_GVDD > .neg" to="net.GND" />
      <trace name="T_GND_AVDD" from=".C_AVDD > .neg" to="net.GND" />
      <trace name="T_GND_AMP1" from=".U_AMP > .DGND" to="net.GND" />
      <trace name="T_GND_AMP2" from=".U_AMP > .AGND" to="net.GND" />
      <trace name="T_GND_AMP3" from=".U_AMP > .PGND1" to="net.GND" thickness={W_PIN} />
      <trace name="T_GND_AMP4" from=".U_AMP > .PGND2" to="net.GND" thickness={W_PIN} />
      <trace name="T_GND_AMP5" from=".U_AMP > .PGND3" to="net.GND" thickness={W_PIN} />
      <trace name="T_GND_AMP6" from=".U_AMP > .PGND4" to="net.GND" thickness={W_PIN} />
      <trace name="T_GND_AMP7" from=".U_AMP > .EP" to="net.GND" />
      <trace name="T_GND_SPKP" from=".C_SPK_P > .neg" to="net.GND" />
      <trace name="T_GND_SPKN" from=".C_SPK_N > .neg" to="net.GND" />
      <trace name="T_GND_SNBP" from=".R_SNB_P > .pin2" to="net.GND" />
      <trace name="T_GND_SNBN" from=".R_SNB_N > .pin2" to="net.GND" />
      <trace name="T_GND_DETB" from=".R_DET_B > .pin2" to="net.GND" />
      <trace name="T_GND_DETC" from=".C_DET > .neg" to="net.GND" />

      {/* TAS5825M thermal vias live in its footprint (imports/TAS5825MRHBR.tsx) */}

      {/* =====================================================================
          SILKSCREEN LEGENDS (terminal polarity & part orientation)
         ===================================================================== */}
      <LEGENDS />

      {/* =====================================================================
          GND POURS (top + inner1 + bottom), cut back under the ESP32 antenna
         ===================================================================== */}
      {/* =====================================================================
          HIGH-CURRENT NET POURS ("unbroken" = router keeps signal traces out)
          The autorouter only treats trace thickness as best-effort, so every
          path that carries amplifier current gets solid copper instead.
         ===================================================================== */}
      {/* PVDD plane on inner2: a band under the amp's bottom side out to both
          bulk caps, plus a spur up to the top PVDD pair. Kept off the amp->ESP32
          digital channel so that stays routable. */}
      <copperpour name="PVDD_INNER2" layer="inner2" connectsTo="net.PVDD_24V" unbroken clearance="0.3mm"
        outline={[{ x: 3.0, y: -14.0 }, { x: 35.5, y: -14.0 }, { x: 35.5, y: -9.0 }, { x: 6.5, y: -9.0 }, { x: 6.5, y: -1.0 }, { x: 3.0, y: -1.0 }]} />
      {/* PVDD pin pairs (top): pins + their 100 nF cap + a via straight down
          into the inner2 PVDD plane, so each pair reaches the plane in <1 mm. */}
      <copperpour name="PVDD_PINS_T" layer="top" connectsTo="net.PVDD_24V" unbroken clearance="0.15mm"
        outline={[{ x: 5.05, y: -3.95 }, { x: 5.95, y: -3.95 }, { x: 5.95, y: -1.4 }, { x: 5.05, y: -1.4 }]} />
      <copperpour name="PVDD_PINS_B" layer="top" connectsTo="net.PVDD_24V" unbroken clearance="0.15mm"
        outline={[{ x: 5.05, y: -10.4 }, { x: 5.95, y: -10.4 }, { x: 5.95, y: -8.05 }, { x: 5.05, y: -8.05 }]} />
      <via name="V_PVDD_T" connectsTo="net.PVDD_24V" fromLayer="top" toLayer="bottom" outerDiameter="0.6mm" holeDiameter="0.3mm" pcbX={5.5} pcbY={-2.85} />
      <via name="V_PVDD_B" connectsTo="net.PVDD_24V" fromLayer="top" toLayer="bottom" outerDiameter="0.6mm" holeDiameter="0.3mm" pcbX={5.5} pcbY={-9.15} />
      {/* PBTL switch nodes (top): amp output corners -> inductor inputs. Normal
          fill (not reserved) so the bootstrap traces can pass between pins. */}
      <copperpour name="SW_N_TOP" layer="top" connectsTo="net.PBTL_SW_N" clearance="0.15mm"
        outline={[{ x: -5.9, y: -0.9 }, { x: 4.9, y: -0.9 }, { x: 4.9, y: -3.95 }, { x: 4.55, y: -3.95 }, { x: 4.55, y: -3.3 }, { x: 3.3, y: -3.3 }, { x: 3.3, y: -5.05 }, { x: 3.95, y: -5.05 }, { x: 3.95, y: -5.45 }, { x: -5.9, y: -5.45 }]} />
      <copperpour name="SW_P_TOP" layer="top" connectsTo="net.PBTL_SW_P" clearance="0.15mm"
        outline={[{ x: -5.9, y: -6.55 }, { x: 3.95, y: -6.55 }, { x: 3.95, y: -6.95 }, { x: 3.3, y: -6.95 }, { x: 3.3, y: -8.7 }, { x: 4.55, y: -8.7 }, { x: 4.55, y: -8.05 }, { x: 4.9, y: -8.05 }, { x: 4.9, y: -12.0 }, { x: -5.9, y: -12.0 }]} />
      {/* SPK+ (top): inductor -> filter cap -> left terminal pole */}
      <copperpour name="SPK_P_TOP" layer="top" connectsTo="net.SPK_OUT_P" unbroken clearance="0.3mm"
        outline={[{ x: -26.5, y: -8.3 }, { x: -18.0, y: -8.3 }, { x: -18.0, y: -11.7 }, { x: -9.0, y: -11.7 }, { x: -9.0, y: -12.9 }, { x: -20.6, y: -12.9 }, { x: -20.6, y: -29.0 }, { x: -26.5, y: -29.0 }]} />
      {/* SPK- (inner2, crosses under SPK+): inductor -> filter cap -> right terminal pole */}
      <copperpour name="SPK_N_INNER2" layer="inner2" connectsTo="net.SPK_OUT_N" unbroken clearance="0.3mm"
        outline={[{ x: -20.2, y: -0.3 }, { x: -9.0, y: -0.3 }, { x: -9.0, y: -4.7 }, { x: -15.8, y: -4.7 }, { x: -15.8, y: -28.5 }, { x: -19.2, y: -28.5 }, { x: -19.2, y: -4.7 }, { x: -20.2, y: -4.7 }]} />
      <copperpour
        name="GND_TOP"
        layer="top"
        connectsTo="net.GND"
        clearance="0.3mm"
        outline={[
          { x: -35.5, y: 29.5 },
          { x: 5.0, y: 29.5 },
          { x: 5.0, y: 18.5 },
          { x: 35.5, y: 18.5 },
          { x: 35.5, y: -29.5 },
          { x: 5.0, y: -29.5 },
          { x: 5.0, y: -0.8 },
          { x: -27.0, y: -0.8 },
          { x: -27.0, y: -29.5 },
          { x: -35.5, y: -29.5 },
        ]}
      />
      <copperpour
        name="GND_INNER1"
        layer="inner1"
        connectsTo="net.GND"
        clearance="0.3mm"
        outline={[
          { x: -35.5, y: -29.5 },
          { x: 35.5, y: -29.5 },
          { x: 35.5, y: 18.5 },
          { x: 5.0, y: 18.5 },
          { x: 5.0, y: 29.5 },
          { x: -35.5, y: 29.5 },
        ]}
      />
      <copperpour
        name="GND_BOTTOM"
        layer="bottom"
        connectsTo="net.GND"
        clearance="0.3mm"
        outline={[
          { x: -35.5, y: -29.5 },
          { x: 35.5, y: -29.5 },
          { x: 35.5, y: 18.5 },
          { x: 5.0, y: 18.5 },
          { x: 5.0, y: 29.5 },
          { x: -35.5, y: 29.5 },
        ]}
      />
      {/* System block diagram (System tab only: no copper, nets or BOM lines) */}
      <SystemDiagram />
    </board>
  )
}

/**
 * Silkscreen legends. All text is drawn with <StrokeText> (0.16 mm strokes,
 * ~1.0 mm cap height) because tscircuit's built-in silkscreen text is only
 * 0.09 x font-size thick, which is too fine for a PCB house to print reliably.
 * Positions were fitted with exact glyph geometry so no label touches a pad,
 * via, hole, other silkscreen, another label or the board edge. Reference
 * designators are hidden on the parts themselves (see pcbStyle on the sheet
 * groups); the larger parts get their designator as a label below.
 * If the routing changes, re-check these positions.
 */
const LEGENDS = () => (
  <>
    {/* ---- Board name ---- */}
    <StrokeText t="Jarvis Speaker v1.0" x={-13} y={29.2} size={1.6} />

    {/* ---- Speaker output (bottom-left). Left pole = SPK+, right = SPK- ---- */}
    <StrokeText t="SPEAKER OUT" x={-20} y={-13.8} size={1.45} />
    <StrokeText t="NO 24V" x={-20} y={-15.5} size={1.45} />
    <StrokeText t="+" x={-22.55} y={-17.35} size={2.2} />
    <StrokeText t="-" x={-17.55} y={-17.35} size={2.2} />

    {/* ---- 24V input (bottom-right), boxed so it reads differently from the speaker
         terminal. Left pole = +24V, right = GND ---- */}
    <StrokeText t="24V DC IN" x={13.5} y={-14.55} size={1.45} />
    <StrokeText t="MAX 26V" x={15} y={-16.25} size={1.45} />
    <StrokeText t="+" x={10.45} y={-17.35} size={2.2} />
    <StrokeText t="-" x={15.45} y={-17.35} size={2.2} />
    <silkscreenrect pcbX={13} pcbY={-22.15} width={13} height={17.1} strokeWidth={0.16} />

    {/* Diodes: cathode (pin2) is on the +X side of each footprint */}
    <CathodeBar x={23.5 + 3.85} y={-28} len={2.6} />
    <CathodeBar x={-10.5 + 3.7} y={25.5} len={2.0} />
    <CathodeBar x={-22.5 + 3.7} y={13.5} len={2.0} />
    {/* Gate zener D_ZG: cathode (pin1) on the -X side, to PVDD_IN */}
    <CathodeBar x={29.5 - 2.65} y={-23} len={1.6} />
    {/* LEDs: cathode (pin2) on the +X side */}
    <CathodeBar x={-33 + 1.6} y={-16} len={1.0} />
    <CathodeBar x={-33 + 1.6} y={-18.5} len={1.0} />
    {/* Electrolytic bulk caps: footprints print their own + marks */}

    {/* ---- Button, LED and connector labels ---- */}
    <StrokeText t="USB" x={-32.64} y={13.04} size={1.45} />
    <StrokeText t="RST" x={-29.8} y={-0.34} size={1.45} />
    <StrokeText t="BOOT" x={-23.97} y={-10.8} size={1.45} />
    <StrokeText t="PWR" x={-35.23} y={-13.81} size={1.45} rot={90} />
    <StrokeText t="WIFI" x={-35.23} y={-21.05} size={1.45} rot={90} />

    {/* ---- Test points and UART ---- */}
    <StrokeText t="UART" x={31} y={15} size={1.45} />
    <StrokeText t="24V" x={-6.6} y={-18.69} size={1.45} rot={90} />
    <StrokeText t="3V3" x={-4.1} y={-19.54} size={1.45} />
    <StrokeText t="GND" x={-1.1} y={-18.7} size={1.45} rot={90} />
    <StrokeText t="TX" x={28.4} y={13.44} size={1.45} />
    <StrokeText t="RX" x={30.9} y={13.44} size={1.45} />
    <StrokeText t="GND" x={33.9} y={13.46} size={1.45} />
    <StrokeText t="BCK" x={10.3} y={-0.54} size={1.45} layer="bottom" />
    <StrokeText t="LRC" x={15.8} y={-4.28} size={1.45} rot={90} layer="bottom" />
    <StrokeText t="DAT" x={7.87} y={-3.5} size={1.45} layer="bottom" />
    <StrokeText t="SDA" x={14.3} y={-6.83} size={1.45} rot={90} layer="bottom" />
    <StrokeText t="SCL" x={10.3} y={-10.49} size={1.45} rot={90} layer="bottom" />
    <StrokeText t="FLT" x={12.8} y={-9.31} size={1.45} rot={90} layer="bottom" />

    {/* ---- Reference designators for the larger parts ---- */}
    <StrokeText t="U_AMP" x={3.75} y={-4} size={1.45} rot={90} layer="bottom" />
    <StrokeText t="U_ESP32" x={29.44} y={17.26} size={1.45} />
    <StrokeText t="U_BUCK" x={-15.19} y={17.9} size={1.45} rot={90} />
    <StrokeText t="J_PWR" x={3.85} y={-24.48} size={1.45} />
    <StrokeText t="J_SPK" x={-27.2} y={-24.48} size={1.45} rot={90} />
    <StrokeText t="Q_REV" x={28.25} y={-17.15} size={1.45} />
    <StrokeText t="F1" x={26.67} y={-15.41} size={1.45} />
    <StrokeText t="FB1" x={26.46} y={-19.7} size={1.45} rot={90} />
    <StrokeText t="D_TVS" x={34.65} y={-21.65} size={1.45} rot={90} />
    <StrokeText t="D_PROT" x={-10.5} y={22.75} size={1.45} />
    <StrokeText t="D_USB" x={-22.5} y={16.25} size={1.45} />
    <StrokeText t="L_SPK_P" x={-12.88} y={-10.38} size={1.45} rot={90} />
    <StrokeText t="L_SPK_N" x={-8.38} y={2.5} size={1.45} />
    <StrokeText t="L_BUCK" x={-13.05} y={4.05} size={1.45} />
    <StrokeText t="C_PVDD_BULK1" x={29.1} y={1.75} size={1.45} />
    <StrokeText t="C_PVDD_BULK2" x={31.2} y={3.62} size={1.15} />

    {/* IC pin-1 dots */}
    <Pin1Dot x={5.8} y={23.4} />
    <Pin1Dot x={3.2} y={-9.0} />
    <Pin1Dot x={-14.0} y={11.2} />
  </>
)
