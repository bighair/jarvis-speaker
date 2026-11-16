import * as React from "react"
/**
 * Amp PDN / power-up timing (passive and ideal-source model only).
 * The TAS5825M, LMR51420 and ESP32 have no simulation models, so they are
 * replaced by assumptions:
 *   PVDD : 0 -> 23.5 V ramp over ~290 us (from the inrush sim), starts at 1 ms
 *   3V3  : 0 -> 3.3 V linear ramp over 1.5 ms, starts at 2 ms (ASSUMED buck soft start)
 *   EN   : 3V3 -> R_EN 10k -> EN node with C_EN 1 uF (the real board values)
 *   IO17 : modelled as a 3.3 V source behind 40 ohm that goes high at 40 ms.
 *          Real firmware reaches this only after hundreds of ms of boot, so the
 *          sim time is compressed. Before that the pin is high-Z, which the
 *          0 V source stands in for (same result through the 10k pulldown).
 *   PDN  : IO17 -> PDN node, R_PDN_PD 10k to GND (the real board value)
 * Probes: PVDD, 3V3, EN, PDN.
 */
export default () => (
  <board routingDisabled>
    <voltagesource name="V_PVDD" waveShape="square" voltage="23.5V" peakToPeakVoltage="23.5V"
      pulseDelay="1ms" riseTime="290us" fallTime="1us" pulseWidth="150ms" period="300ms" />
    <voltagesource name="V_3V3" waveShape="square" voltage="3.3V" peakToPeakVoltage="3.3V"
      pulseDelay="2ms" riseTime="1.5ms" fallTime="1us" pulseWidth="150ms" period="300ms" />
    <voltagesource name="V_IO17" waveShape="square" voltage="3.3V" peakToPeakVoltage="3.3V"
      pulseDelay="40ms" riseTime="100ns" fallTime="100ns" pulseWidth="100ms" period="300ms" />
    <resistor name="R_IO" resistance="40" footprint="0603" />
    <resistor name="R_PDN_PD" resistance="10k" footprint="0603" />
    <resistor name="R_EN" resistance="10k" footprint="0603" />
    <capacitor name="C_EN" capacitance="1uF" footprint="0603" />

    <trace from=".V_PVDD > .pin1" to="net.PVDD" />
    <trace from=".V_PVDD > .pin2" to="net.GND" />
    <trace from=".V_3V3 > .pin1" to="net.V3P3" />
    <trace from=".V_3V3 > .pin2" to="net.GND" />
    <trace from=".V_IO17 > .pin1" to=".R_IO > .pin1" />
    <trace from=".V_IO17 > .pin2" to="net.GND" />
    <trace from=".R_IO > .pin2" to="net.PDN" />
    <trace from=".R_PDN_PD > .pin1" to="net.PDN" />
    <trace from=".R_PDN_PD > .pin2" to="net.GND" />
    <trace from=".R_EN > .pin1" to="net.V3P3" />
    <trace from=".R_EN > .pin2" to="net.EN" />
    <trace from=".C_EN > .pin1" to="net.EN" />
    <trace from=".C_EN > .pin2" to="net.GND" />
    <voltageprobe name="VP_PVDD" connectsTo="net.PVDD" />
    <voltageprobe name="VP_3V3" connectsTo="net.V3P3" />
    <voltageprobe name="VP_EN" connectsTo="net.EN" />
    <voltageprobe name="VP_PDN" connectsTo="net.PDN" />
    <analogsimulation duration="80ms" timePerStep="50us" />
  </board>
)
