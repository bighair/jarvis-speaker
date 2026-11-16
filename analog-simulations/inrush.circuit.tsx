import * as React from "react"

/**
 * Hot-plug inrush into the 24 V input: a live 24 V cable is connected to the
 * board, charging the bulk capacitors through cable, PTC fuse, reverse-polarity
 * FET and ferrite.
 *
 *   24 V step -> cable (0.1 ohm + 5 uH) -> PTC (40 mOhm, the cold MINIMUM, so the
 *   worst case) -> P-FET (12 mOhm) -> ferrite (9 mOhm) -> 2 x 220 uF (ESR each)
 *   + 2 x 10 uF ceramic (derated ~5 uF each at 24 V)
 *
 * Cable cases (L20/L50) add loop inductance for longer runs to each room; R3 = 0.3 ohm.
 * The supply is treated as ideal (no current limit), so the peak is an upper
 * bound: a real supply sags or current-limits. Electrolytic ESR is not on the
 * datasheet I have, so it is swept: 0.05 / 0.15 / 0.30 ohm per capacitor.
 */
const Case = ({ id, esr, cabR = "0.1", cabL = "5uH" }: { id: string; esr: string; cabR?: string; cabL?: string }) => (
  <>
    <voltagesource name={`V_${id}`} waveShape="square" voltage="24V" peakToPeakVoltage="24V"
      pulseDelay="20us" riseTime="1us" fallTime="1us" pulseWidth="30ms" period="100ms" />
    <resistor name={`RCAB_${id}`} resistance={cabR} footprint="0603" />
    <inductor name={`LCAB_${id}`} inductance={cabL} footprint="0603" />
    <resistor name={`RPTC_${id}`} resistance="0.04" footprint="0603" />
    <resistor name={`RFET_${id}`} resistance="0.021" footprint="0603" />
    <capacitor name={`CB1_${id}`} capacitance="220uF" footprint="0603" />
    <resistor name={`ESR1_${id}`} resistance={esr} footprint="0603" />
    <capacitor name={`CB2_${id}`} capacitance="220uF" footprint="0603" />
    <resistor name={`ESR2_${id}`} resistance={esr} footprint="0603" />
    <capacitor name={`CC_${id}`} capacitance="10uF" footprint="0603" />
    <trace from={`.V_${id} > .pin1`} to={`net.SRC_${id}`} />
    <trace from={`.RCAB_${id} > .pin1`} to={`net.SRC_${id}`} />
    <trace from={`.RCAB_${id} > .pin2`} to={`net.MID_${id}`} />
    <trace from={`.LCAB_${id} > .pin1`} to={`net.MID_${id}`} />
    <trace from={`.LCAB_${id} > .pin2`} to={`net.CAB_${id}`} />
    <trace from={`.RPTC_${id} > .pin1`} to={`net.CAB_${id}`} />
    <trace from={`.RPTC_${id} > .pin2`} to={`.RFET_${id} > .pin1`} />
    <trace from={`.RFET_${id} > .pin2`} to={`net.PVDD_${id}`} />
    <trace from={`.CB1_${id} > .pin1`} to={`net.PVDD_${id}`} />
    <trace from={`.CB1_${id} > .pin2`} to={`.ESR1_${id} > .pin1`} />
    <trace from={`.ESR1_${id} > .pin2`} to="net.GND" />
    <trace from={`.CB2_${id} > .pin1`} to={`net.PVDD_${id}`} />
    <trace from={`.CB2_${id} > .pin2`} to={`.ESR2_${id} > .pin1`} />
    <trace from={`.ESR2_${id} > .pin2`} to="net.GND" />
    <trace from={`.CC_${id} > .pin1`} to={`net.PVDD_${id}`} />
    <trace from={`.CC_${id} > .pin2`} to="net.GND" />
    <trace from={`.V_${id} > .pin2`} to="net.GND" />
    <voltageprobe name={`VSRC_${id}`} connectsTo={`net.SRC_${id}`} />
    <voltageprobe name={`VMID_${id}`} connectsTo={`net.MID_${id}`} />
    <voltageprobe name={`VCAB_${id}`} connectsTo={`net.CAB_${id}`} />
    <voltageprobe name={`VPVDD_${id}`} connectsTo={`net.PVDD_${id}`} />
  </>
)

export default () => (
  <board routingDisabled>
    {/* ESR sweep at a short cable (5 uH, 0.1 ohm) */}
    <Case id="LO" esr="0.05" />
    <Case id="MID" esr="0.15" />
    <Case id="HI" esr="0.3" />
    {/* Cable sweep at mid ESR: ~5 m, ~20 m and ~50 m runs (loop inductance), plus a thin/long run */}
    <Case id="L20" esr="0.15" cabL="20uH" />
    <Case id="L50" esr="0.15" cabL="50uH" />
    <Case id="L20R3" esr="0.15" cabL="20uH" cabR="0.3" />
    <Case id="L50R3" esr="0.15" cabL="50uH" cabR="0.3" />
    <analogsimulation duration="2ms" timePerStep="0.5us" />
  </board>
)
