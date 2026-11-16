import * as React from "react"
/**
 * Speaker output LC filter in the time domain (one leg of the PBTL output,
 * load = R_speaker / 2; same model as lc-filter.circuit.tsx).
 *
 * Why this file exists: the tscircuit browser preview only has the built-in
 * "spicey" engine. It runs transient simulations with PULSE sources but not AC
 * sweeps or sine sources, so lc-filter-acsweep.circuit.tsx (needs ngspice)
 * shows nothing in the browser. This version uses square waves only.
 *
 *   *_PWM : 0-2 V square at 384 kHz, 50% duty (the amp's PWM carrier).
 *           Output = 1 V average plus the carrier ripple that gets past the filter.
 *   *_STEP: 0 -> 2 V step at 20 us. Shows the filter's overshoot and ringing
 *           (its resonance at ~60-100 kHz and how well the load damps it).
 * Cases: 8 ohm nominal parts (8N) and 4 ohm worst case (4W: L -20%, C -20%).
 * Not modelled: the amp itself (switching, feedback loop) or speaker impedance.
 */
const Leg = ({ id, load, L, C, pwm }: { id: string; load: number; L: string; C: string; pwm: boolean }) => (
  <>
    {pwm ? (
      <voltagesource name={`V_${id}`} waveShape="square" voltage="2V" peakToPeakVoltage="2V"
        pulseDelay="0us" riseTime="10ns" fallTime="10ns" pulseWidth="1.292us" period="2.604us" />
    ) : (
      <voltagesource name={`V_${id}`} waveShape="square" voltage="2V" peakToPeakVoltage="2V"
        pulseDelay="20us" riseTime="10ns" fallTime="10ns" pulseWidth="1s" period="2s" />
    )}
    <resistor name={`RD_${id}`} resistance="0.045" footprint="0603" />
    <inductor name={`L_${id}`} inductance={L} footprint="0603" />
    <resistor name={`RL_${id}`} resistance="0.065" footprint="0603" />
    <capacitor name={`C_${id}`} capacitance={C} footprint="0603" />
    <resistor name={`RLOAD_${id}`} resistance={String(load)} footprint="0603" />
    <trace from={`.V_${id} > .pin1`} to={`.RD_${id} > .pin1`} />
    <trace from={`.RD_${id} > .pin2`} to={`.L_${id} > .pin1`} />
    <trace from={`.L_${id} > .pin2`} to={`.RL_${id} > .pin1`} />
    <trace from={`.RL_${id} > .pin2`} to={`net.OUT_${id}`} />
    <trace from={`.C_${id} > .pin1`} to={`net.OUT_${id}`} />
    <trace from={`.RLOAD_${id} > .pin1`} to={`net.OUT_${id}`} />
    <trace from={`.V_${id} > .pin2`} to="net.GND" />
    <trace from={`.C_${id} > .pin2`} to="net.GND" />
    <trace from={`.RLOAD_${id} > .pin2`} to="net.GND" />
    <voltageprobe name={`VP_${id}`} connectsTo={`net.OUT_${id}`} />
  </>
)
export default () => (
  <board routingDisabled>
    <Leg id="8N_PWM" load={4} L="10uH" C="680nF" pwm />
    <Leg id="4W_PWM" load={2} L="8uH" C="500nF" pwm />
    <Leg id="8N_STEP" load={4} L="10uH" C="680nF" pwm={false} />
    <Leg id="4W_STEP" load={2} L="8uH" C="500nF" pwm={false} />
    <analogsimulation duration="0.1ms" timePerStep="0.02us" />
  </board>
)
