# Jarvis Speaker

A small PCB that turns a passive speaker into a network speaker for Home Assistant. It takes 24 V DC, runs ESPHome with Sendspin on an ESP32-S3, and drives the speaker directly with a TAS5825M Class-D amplifier. There is one board per speaker, so a house can have as many speakers as it has rooms.

The design is written in [tscircuit](https://tscircuit.com) (TypeScript and React). The board is 74 x 62 mm, 4 layers, and is built to be assembled by JLCPCB.

> **Status: proof of concept.** The concept was first tried on the bench with an ESP32 dev board, an Adafruit DAC board and a DollaTek TPA3116D2 100 W mono amplifier board joined by jumper wires. This custom board (v1.0, TAS5825M amp) has been built by JLCPCB, and the first boards play audio through Home Assistant and Sendspin. Testing is at an early stage and the schematic hasn't been independently reviewed.

## Features

- **Power:** 24 V DC in (26.4 V maximum) through a WAGO 235-402 push-in terminal, with a resettable PTC fuse, P-channel reverse-polarity protection, a ferrite bead and an SMBJ24A TVS diode.
- **Controller:** ESP32-S3-WROOM-1-N16R8. The PSRAM is needed for Sendspin audio streaming. USB-C is wired for native flashing, and there are RST and BOOT buttons plus power and Wi-Fi LEDs.
- **Amplifier:** TAS5825M in mono PBTL mode, fed over I2S and controlled over I2C. The amp is held in shutdown at power-up and is released by firmware (ESPHome has a driver for it).
- **Output:** a 10 uH + 0.68 uF LC filter per leg into a WAGO speaker terminal, for 4 to 8 ohm speakers. At 24 V the amp can deliver about 30 W into 8 ohm (an estimate from the datasheet, not a measurement).
- **3.3 V rail:** an LMR51420 buck converter, powered from the 24 V rail or from USB 5 V through an OR-ing diode pair.
- **Protection and monitoring:** a divider reads the supply voltage on IO4. Another divider on IO5 detects voltage wrongly applied to the speaker terminal, so firmware can refuse to enable the amp.
- **Options on the board:** snubber and feed-forward parts are placed but unfitted, and can be added for EMI tuning. There is no microphone by design, so voice input comes from a separate device. The BOOT button doubles as a user button in firmware.

For a part-by-part explanation of the circuit, see [COMPONENTS.md](COMPONENTS.md).

## Repository layout

| Path | Contents |
|---|---|
| `index.circuit.tsx` | The board design and schematic (three sheets: Power, ESP32, Amplifier) |
| `imports/` | Footprints and 3D models for the main parts, imported from JLCPCB/EasyEDA |
| `lib/` | Silkscreen stroke text and the system block diagram |
| `enclosure/` | 3D-printable snap-together case (shallow tray and deep cover), USB-C blanking plug and a board fit-check model (CadQuery source, STL and STEP files, renders) |
| `esphome/` | ESPHome configuration for the board (Sendspin player, amp controls, fault and supply monitoring) |
| `analog-simulations/` | SPICE simulations: PDN timing, hot-plug inrush and the output filter |
| `colours/` | Board previews in each JLCPCB solder mask colour |
| `cad/` | WAGO terminal STEP model, datasheet and KiCad files |
| [`COMPONENTS.md`](COMPONENTS.md) | Every part on the board, what it is and what it does |
| [`TESTING.md`](TESTING.md) | Bring-up and test checklist for the v1.0 board, with results |
| `PROJECT_NOTES.md` | Design decisions, manufacturing notes and open items |

## Getting started

1. Install [Node.js](https://nodejs.org) (or [Bun](https://bun.sh)), then install the tscircuit CLI, which provides the `tsci` command:
   ```
   npm install -g tscircuit      # or: bun install -g tscircuit
   tsci --version                # check it installed
   ```
2. Clone the repository and install its dependencies:
   ```
   git clone https://github.com/bighair/jarvis-speaker.git
   cd jarvis-speaker
   npm install                   # or: bun install
   ```
3. Start the local server from the project folder:
   ```
   tsci dev
   ```
   Open http://localhost:3020. The browser view shows the schematic (three sheets), the PCB, the 3D model and the analog simulations. It also has a System tab with a block diagram of the whole design. Pick a file in the left-hand list, such as `index.circuit.tsx` for the board. Use `tsci dev --port <number>` if port 3020 is taken.
4. Build and check the design:
   ```
   tsci build                    # builds the board and reports errors
   tsci build analog-simulations/pdn-timing.circuit.tsx   # build one file
   npm run typecheck             # TypeScript check
   ```

If you'd rather not install the CLI globally, run `npx tsci dev` inside the project after `npm install`.

## Manufacturing

- Order 4-layer FR-4, 1.6 mm. The board uses ordinary through vias only.
- JLCPCB will only place the ESP32 module with Standard PCBA. That service requires 70 mm or more per side, so JLCPCB adds 5 mm edge rails to the 74 x 62 mm board.
- Gerbers, BOM and CPL are generated from the design. They are not stored in this repository.
- Every part has an LCSC number in the design. The bulk capacitors (C178549) are often out of stock. The identical EEEFK1H221GP (C343913) can be swapped in.

## Firmware

`esphome/jarvis-speaker.yaml` is the ESPHome configuration. It needs ESPHome 2026.11 or newer. Copy `esphome/secrets.example.yaml` to `secrets.yaml` and fill it in. The first flash goes over USB-C: hold BOOT, tap RST, release BOOT. After that, update over the air.

It gives you:
- a Sendspin and media player endpoint, with the amp mixing stereo down to mono in hardware
- an amp switch (deep sleep when idle), mixer mode select and a "clear faults" button
- fault sensors read from the amp, plus the hardware FAULT pin
- supply voltage, a supply over-voltage alert and a check for voltage on the speaker terminals
- the BOOT button as a Home Assistant entity

The I2C address is 0x4C. The `tas58xx` component handles the PDN timing for you.

## Known risks

- The filter inductors are marginal for 4 ohm speakers at full power. Cap the volume in ESPHome until you've measured.
- The mains-side supply is out of scope. Use a regulated 24 V DC supply, and size it for the number of boards it feeds. The bench prototype (a TPA3116D2 Class-D amp board, not this design) driving two 8 ohm speakers at full volume from a 24 V bench supply drew about 0.2 A (a supply display reading, not a peak measurement). Both amps are Class-D on a 24 V rail, so that is a useful guide to typical draw. The gain and volume control differ, though, so "full volume" may not mean the same output level. Two v1.0 boards playing music at full volume drew about 6 W in total (3 W each) on a bench supply. The TAS5825M can draw far more at full-scale output (about 34 W into 8 ohm on a continuous sine), so budget about 6 W per board for loud bass (about 4 boards per 36 W supply). The tone tests and sizing are in `PROJECT_NOTES.md`.
- Mains wiring must be done by a qualified person.

## Licence

No licence has been chosen yet. Until one is added, all rights are reserved. The WAGO model and datasheet in `cad/` belong to WAGO.
