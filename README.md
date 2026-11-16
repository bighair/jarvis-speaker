# Jarvis Speaker

A small PCB that turns a passive speaker into a network speaker for Home Assistant. It takes 24 V DC, runs ESPHome with Sendspin on an ESP32-S3, and drives the speaker directly with a TAS5825M Class-D amplifier. There is one board per speaker, so a house can have as many speakers as it has rooms.

The design is written in [tscircuit](https://tscircuit.com) (TypeScript and React). The board is 74 x 62 mm, 4 layers, and is built to be assembled by JLCPCB.

> **Status: proof of concept.** A first run of 5 boards has been ordered from JLCPCB. No hardware has been built and tested yet, and the schematic hasn't been independently reviewed. Don't treat it as proven until a board has been brought up.

## Features

- **Power:** 24 V DC in (26.4 V maximum) through a WAGO 235-402 push-in terminal, with a resettable PTC fuse, P-channel reverse-polarity protection, a ferrite bead and an SMBJ24A TVS diode.
- **Controller:** ESP32-S3-WROOM-1-N16R8. The PSRAM is needed for Sendspin audio streaming. USB-C is wired for native flashing, and there are RST and BOOT buttons plus power and Wi-Fi LEDs.
- **Amplifier:** TAS5825M in mono PBTL mode, fed over I2S and controlled over I2C. The amp is held in shutdown at power-up and is released by firmware (ESPHome has a driver for it).
- **Output:** a 10 uH + 0.68 uF LC filter per leg into a WAGO speaker terminal, for 4 to 8 ohm speakers. At 24 V the amp can deliver about 30 W into 8 ohm (an estimate from the datasheet, not a measurement).
- **3.3 V rail:** an LMR51420 buck converter, powered from the 24 V rail or from USB 5 V through an OR-ing diode pair.
- **Protection and monitoring:** a divider reads the supply voltage on IO4. Another divider on IO5 detects voltage wrongly applied to the speaker terminal, so firmware can refuse to enable the amp.
- **Options on the board:** footprints for an I2S MEMS microphone and an action button are placed but left unfitted, for a later voice-satellite build. Snubber and feed-forward parts are also unfitted and can be added for EMI tuning.

## Repository layout

| Path | Contents |
|---|---|
| `index.circuit.tsx` | The board design and schematic (three sheets: Power, ESP32, Amplifier) |
| `imports/` | Footprints and 3D models for the main parts, imported from JLCPCB/EasyEDA |
| `lib/` | Silkscreen stroke text and the system block diagram |
| `analog-simulations/` | SPICE simulations: PDN timing, hot-plug inrush and the output filter |
| `colours/` | Board previews in each JLCPCB solder mask colour |
| `cad/` | WAGO terminal STEP model, datasheet and KiCad files |
| `PROJECT_NOTES.md` | Design decisions, manufacturing notes and open items |

## Getting started

You need [Bun](https://bun.sh) or Node.js. Then:

```
bun install        # or: npm install
bun run dev        # opens the tscircuit browser view (schematic, PCB, 3D, simulations)
bun run build      # builds the board and checks it
bun run typecheck  # TypeScript check
```

The browser view also has a System tab with a block diagram of the whole design.

## Manufacturing

- Order 4-layer FR-4, 1.6 mm. The board uses ordinary through vias only.
- JLCPCB will only place the ESP32 module with Standard PCBA. That service requires 70 mm or more per side, so JLCPCB adds 5 mm edge rails to the 74 x 62 mm board.
- Gerbers, BOM and CPL are generated from the design. They are not stored in this repository.
- Every part has an LCSC number in the design. The bulk capacitors (C178549) are often out of stock. The identical EEEFK1H221GP (C343913) can be swapped in.

## Firmware

Use ESPHome with its TAS5825M driver, and set the amp to PBTL mode. The I2C address is 0x4C (the default). Wait at least 5 ms between PDN going high and the I2S clocks starting, as the amp's datasheet requires.

## Known risks

- The amp has never driven a real load, and the filter inductors are marginal for 4 ohm speakers at full power. Cap the volume in ESPHome until you've measured.
- The mains-side supply is out of scope. Use a regulated 24 V DC supply, and size it for the number of boards it feeds. One Mean Well HDR-30-24 only covers about one board at peak.
- Mains wiring must be done by a qualified person.

## Licence

No licence has been chosen yet. Until one is added, all rights are reserved. The WAGO model and datasheet in `cad/` belong to WAGO.
