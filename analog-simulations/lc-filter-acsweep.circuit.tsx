import * as React from "react"

/**
 * Speaker output LC filter, AC sweep (per leg of the PBTL output).
 *
 * NOTE: AC sweeps need ngspice, which only the CLI has. Run it with
 *   npx tsci build analog-simulations/lc-filter-acsweep.circuit.tsx --simulation-svgs
 * and open dist/analog-simulations/lc-filter-acsweep/simulation.svg. The browser
 * preview cannot run this file; lc-filter-time.circuit.tsx is the browser version.
 *
 * The differential filter is symmetric: each leg has L = 10 uH in series and
 * C = 0.68 uF to ground, with the speaker across the two legs. For a
 * differential signal the midpoint of the speaker is a virtual ground, so one
 * leg with a load of R_speaker / 2 gives the same frequency response.
 *
 *   drive (45 mOhm, two 90 mOhm FETs in parallel) -> L (+ DCR) -> OUT -> C || R/2
 *
 * Four cases: 8 ohm and 4 ohm speakers, each at nominal parts and at a worst
 * case (L -20% from tolerance, C -20% from tolerance + DC-bias derating).
 * Not modelled: the amp itself (switching, feedback loop) or speaker impedance.
 */
const Leg = ({ id, load, L, C }: { id: string; load: number; L: string; C: string }) => (
  <>
    <voltagesource name={`V_${id}`} voltage="0V" acMagnitude="1V" />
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
    <Leg id="8N" load={4} L="10uH" C="680nF" />
    <Leg id="8W" load={4} L="8uH" C="500nF" />
    <Leg id="4N" load={2} L="10uH" C="680nF" />
    <Leg id="4W" load={2} L="8uH" C="500nF" />
    <analogacsweepsimulation
      sweepType="decade"
      startFrequency="100Hz"
      stopFrequency="2MHz"
      samplesPerInterval={60}
      spiceEngine="ngspice"
     
    />
  </board>
)
