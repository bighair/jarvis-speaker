# Jarvis Speaker components

What every part on the board is and what it does. Names are the reference designators in `index.circuit.tsx`, which is the source of truth. Update this file whenever a part is added, removed, renamed or changes value. Part numbers and LCSC codes live in `index.circuit.tsx` and the BOM, not here.

The board does three jobs: it takes in 24 V, a WiFi chip (the ESP32-S3) receives audio over the network, and a Class-D amplifier (the TAS5825M) drives the speaker. The sections below follow the order power and audio flow through the board.

## 1. 24 V input and protection

Power path: J_PWR → F1 → Q_REV → D_TVS → FB1 → 24 V rail (called PVDD, the amp's power supply).

| Part | What it is | What it does here |
|---|---|---|
| **J_PWR** | WAGO 235-402 push-button terminal | Connects the 24 V supply wires. Left pole is +24 V, right pole is ground. |
| **F1** | Resettable fuse (PTC), 1.5 A hold, 3 A trip | Heats up and goes high-resistance if too much current flows, for example from a short. It resets once the fault is removed. It is sized not to trip on the surge when the big capacitors charge at plug-in. |
| **Q_REV** | AO4485 P-channel MOSFET, 40 V | Reverse-polarity protection. Wired correctly, it switches on and passes current with very little loss (12 mΩ). Wired backwards, it stays off and blocks the supply, so nothing gets reversed voltage. |
| **R_QG** | 47 kΩ resistor | Pulls the MOSFET's gate to ground, which turns it on when polarity is correct. |
| **D_ZG** | BZT52C15 15 V zener diode | Limits the MOSFET's gate-to-source voltage to 15 V. Without it, the full 24 V across the gate could damage the FET. |
| **D_TVS** | SMBJ24A surge suppressor (TVS diode) | Conducts hard and clamps the rail if a voltage spike arrives on the supply wires, for example from hot-plugging or a long cable. |
| **FB1** | Murata BLM41PG600SN1L ferrite bead, 6 A | Blocks high-frequency switching noise from the amplifier, so it doesn't travel back out along the supply cable and radiate. |

## 2. Supply monitor

| Part | What it is | What it does here |
|---|---|---|
| **R_VSENSE_TOP / R_VSENSE_BOT** | 100 kΩ and 10 kΩ resistors (voltage divider) | Scale the 24 V rail down by 11 to about 2.2 V, which the ESP32 can measure on GPIO4. The firmware reports the supply voltage to Home Assistant. |
| **C_VSENSE** | 100 nF capacitor | Smooths the reading so amplifier noise doesn't make it jump around. |

## 3. 3.3 V power supply (buck converter)

This stage makes 3.3 V for the ESP32 and the amp's logic.

| Part | What it is | What it does here |
|---|---|---|
| **D_PROT** | SS34 Schottky diode | Feeds the 24 V rail into the converter. It also stops USB 5 V flowing back into the 24 V side. |
| **D_USB** | SS34 Schottky diode | Feeds USB 5 V into the converter, so you can power the ESP32 from a laptop to flash it with no 24 V connected. It also stops 24 V reaching your laptop's USB port. With both diodes, whichever source is higher supplies the converter. |
| **U_BUCK** | TI LMR51420 buck converter | Switches about 1.1 million times a second to step 24 V (or 5 V) down to 3.3 V efficiently. A linear regulator would turn most of the power into heat. |
| **C_BUCK_IN** (10 µF) and **C_BUCK_HF** (100 nF) | Input capacitors | Supply the pulses of current the converter draws on each switching cycle, so they don't come down the wires. The small one handles the highest frequencies. |
| **R_BUCK_EN** | 100 kΩ resistor | Ties the converter's enable pin high, so it runs whenever power is present. |
| **C_BST** | 100 nF bootstrap capacitor | Gives the converter's internal high-side switch the extra gate voltage it needs to turn on. |
| **L_BUCK** | 10 µH shielded inductor | Stores energy between switching pulses and smooths the output into a steady current. |
| **R_FB_TOP / R_FB_BOT** | 100 kΩ and 22.1 kΩ resistors | Set the output voltage. The converter adjusts itself until the divider's midpoint is 0.6 V, which works out to 3.3 V. |
| **C_FF** | 47 pF capacitor, **not fitted** | An optional footprint. Fit it only if the 3.3 V rail dips during sudden load changes. |
| **C_BUCK_OUT1 / C_BUCK_OUT2** | 22 µF capacitors | Smooth the 3.3 V output and supply sudden demand, such as the ESP32's WiFi transmit bursts. |
| **R_LED_PWR / LED_PWR** | 22 kΩ resistor and green LED | Power light. It runs from the 24 V rail at about 1 mA, so it means "24 V present", not just "3.3 V present", which USB alone would also give. |

## 4. ESP32-S3 (the brain)

| Part | What it is | What it does here |
|---|---|---|
| **U_ESP32** | ESP32-S3-WROOM-1 module (16 MB flash, 8 MB RAM, built-in antenna) | Runs ESPHome. It joins WiFi, receives the audio stream (Sendspin), sends it to the amp as digital audio (I2S), configures the amp over I2C, and reads the voltage and speaker-detect inputs. |
| **C_ESP_DEC1 / C_ESP_DEC2** | 22 µF and 100 nF capacitors | Local reservoir and noise filter at the module's power pin. WiFi transmission draws sharp current spikes. |
| **R_EN / C_EN** | 10 kΩ resistor and 1 µF capacitor | Hold the ESP32 in reset for about 10 ms at power-up, so it starts only once the supply is stable. |
| **SW_RST** | Tactile switch | Reset button. It shorts the enable pin to ground and restarts the ESP32. |
| **R_BOOT / SW_BOOT** | 10 kΩ pull-up and tactile switch | Boot button. Held during reset, it puts the ESP32 into flashing mode. Otherwise the resistor keeps the pin high so it boots normally. |
| **R_LED_WIFI / LED_WIFI** | 330 Ω resistor and blue LED on GPIO21 | WiFi status light: flashes while searching, solid once connected. |

## 5. USB-C

| Part | What it is | What it does here |
|---|---|---|
| **J_USB** | USB-C receptacle | Used for flashing firmware, serial logs and 5 V power. It is wired so either plug orientation works. |
| **R_CC1 / R_CC2** | 5.1 kΩ resistors | Tell a USB-C charger or laptop that this is a device wanting 5 V. Without them, a USB-C source won't turn on its power. |
| **U_ESD** | USBLC6-2SC6 ESD protection | Absorbs static discharge from fingers or cables before it reaches the ESP32's USB pins. |
| **R_USBDM / R_USBDP** | 22 Ω resistors | Series resistors on the two USB data lines. They damp ringing on the fast signal edges. |

## 6. Amplifier

| Part | What it is | What it does here |
|---|---|---|
| **U_AMP** | TI TAS5825M Class-D amplifier | Takes digital audio from the ESP32 and switches the 24 V rail on and off very fast to drive the speaker. It has a built-in processor for volume, EQ and protection. It is wired in mono PBTL mode, where its two channels are paralleled to drive one speaker with more current. |
| **C_PVDD_BULK1 / C_PVDD_BULK2** | 220 µF 50 V electrolytic capacitors | Bulk energy store for bass. They supply the large, fast current peaks the supply cable can't deliver quickly. |
| **C_PVDD_T10U, C_PVDD_B10U** (10 µF) and **C_PVDD_T100N, C_PVDD_B100N** (100 nF) | Ceramic capacitors | Sit right at each pair of amp power pins and supply the fastest switching currents. TI requires these. |
| **C_BSTA_P, C_BSTA_N, C_BSTB_P, C_BSTB_N** | 470 nF bootstrap capacitors | Same job as C_BST in the buck. They let the amp's high-side output switches turn fully on. There is one for each of the four output stages. |
| **C_DVDD / C_DVDD2** | 100 nF and 4.7 µF capacitors | Decouple the amp's 3.3 V logic supply. |
| **C_AVDD, C_GVDD, C_VRDIG** | 1 µF capacitors | Stabilise three regulators inside the amp: the analog supply, the gate-drive supply and the digital core supply. |
| **R_ADR** | 0 Ω resistor | Sets the amp's I2C address to 0x4C, which is ESPHome's default. |
| **R_I2C_SDA / R_I2C_SCL** | 4.7 kΩ pull-ups | Pull-up resistors for the I2C bus, the two-wire control link the ESP32 uses to configure the amp. The bus needs them to work. |
| **R_PDN_PD** | 10 kΩ pull-down on the amp's shutdown pin | Keeps the amp off until the ESP32 deliberately enables it on GPIO17. This stops pops and stray output during boot or a firmware crash. |
| **R_FAULT_PU** | 10 kΩ pull-up | The amp's fault output (to GPIO18) can only pull low. This resistor holds the line high, so a low means "fault": overcurrent, overheat or a short. |

## 7. Output filter and speaker terminal

| Part | What it is | What it does here |
|---|---|---|
| **L_SPK_P / L_SPK_N** | Bourns SRP7050TA 10 µH power inductors | Together with the capacitors below, they form a low-pass filter (about 60 kHz). The filter removes the amp's high-frequency switching and leaves the audio, which cuts radio interference from the speaker wires. |
| **C_SPK_P / C_SPK_N** | 680 nF 100 V capacitors | The capacitor half of that filter. |
| **C_SNB_P/N, R_SNB_P/N** | 1 nF and 3.3 Ω snubbers, **not fitted** | Optional footprints for taming ringing on the switching outputs if EMI testing shows a problem. |
| **R_DET_P, R_DET_N, R_DET_B, C_DET** | 100 kΩ, 100 kΩ, 10 kΩ resistors and a 100 nF capacitor | Speaker-terminal DC detect, read on GPIO5. With the amp off, a voltage here means someone has wired the 24 V supply into the speaker terminal, and the firmware then refuses to enable the amp. This matches the "NO 24V" warning on the silkscreen. |
| **J_SPK** | WAGO 235-402 terminal | Speaker wires. Left is +, right is −. Neither wire is ground, because in PBTL mode both are driven. |

## 8. Test points, holes and fiducials

| Part | What it does here |
|---|---|
| **TP_24V, TP_3V3, TP_GND1** | Probe pads for checking the supply rails at bring-up. |
| **TP_TX, TP_RX, TP_GND2** | ESP32 serial port, a backup way to get logs or flash firmware if USB fails. |
| **TP_BCLK, TP_LRCK, TP_DOUT, TP_SDA, TP_SCL, TP_FLT** (underside) | Probe points for the audio, I2C and fault signals between the ESP32 and the amp, for scope debugging. |
| **MH_TL, MH_TR, MH_BL, MH_BR** | M3 mounting holes. They are deliberately not connected to ground, so a screw into a metal speaker part can't short an amp output. This also keeps copper away from the ESP32 antenna. |
| **FID1–FID3** | Fiducials: copper dots the JLCPCB pick-and-place machine's camera uses to line up the board. |

The reasons behind these choices, with datasheet references, are in `PROJECT_NOTES.md`.
