# Jarvis Speaker: project notes

Rebuilt from the Kiro session "Smart speaker board: legends, schematic, 3D" (Nov 12 to Nov 16, 2026, 45 prompts), stored under the old folder name `smart-speaker-adapter`. These notes record decisions and status, and have since been extended with the ESPHome firmware and the enclosure work. The code in `index.circuit.tsx` is the source of truth for the board, `esphome/jarvis-speaker.yaml` for the firmware and `enclosure/enclosure.py` for the case.

## Goal and requirements
- Board that turns a passive speaker into a smart speaker for Home Assistant.
- 24 V DC input (maximum), ESPHome with Sendspin, one board per speaker. About 16 speakers eventually, 2 or more in the larger communal rooms.
- Speaker impedance is not chosen yet. The amp supports 4 to 8 ohm. Avoid 2 ohm and 70/100 V line speakers.
- Mounted on the back of the speaker above the speaker terminals. Power in and speaker out are both on the bottom edge.

## Architecture
- 24 V in (WAGO 235-402/331-000, C7461083) -> PTC fuse (1812, 30 V or more, 1.5 to 2 A hold) -> P-FET reverse-polarity protection (zener on gate, pull-down) -> ferrite bead FB1 + SMBJ24A TVS -> `PVDD_24V`.
- LMR51420 buck makes 3.3 V from PVDD or USB 5 V (two SS34 diodes).
- ESP32-S3-WROOM-1-N16R8 (PSRAM needed for Sendspin; avoid GPIO35 to 37) drives the TAS5825M over 3-wire I2S, I2C and PDN. Amp FAULT goes back to the ESP32. USB-C on GPIO19/20 for flashing.
- TAS5825M in mono PBTL mode -> 10 uH + 0.68 uF LC filter (SRP7050TA-100M inductors, C2041441) -> speaker terminal.
- Monitoring: PVDD voltage on IO4, speaker DC-detect dividers on IO5 (blocks amp enable if 24 V is wired to the speaker terminal).
- No microphone or action button on this revision, by decision (review item 5, option C). Voice input is handled by a separate solution. The BOOT button is the only user button.
- Board: 74 x 62 mm, 4 layers, 4 mm corner radius. Four non-plated M3 mounting holes (3.2 mm at X +/-33, Y +/-27) with copper kept clear.
- Main file `index.circuit.tsx`. Helpers: `lib/strokeText` (silkscreen text with a 0.16 mm stroke), `lib/systemDiagram` (System tab diagram). Real JLCPCB/EasyEDA parts are in `imports/`.

## Decisions and why
- **24 V kept** (not 18 V). Max power is about 30 W into 8 ohm at 24 V and about 17 W at 18 V. Costs nothing on the board and keeps the speaker choice open. Cap volume in ESPHome once speakers are chosen, especially for 4 ohm.
- **Supply:** Mean Well HDR-30-24 (regulated 24 V DC, 36 W) is fine electrically. Measured on the bench prototype (two 8 ohm speakers, 24 V, full volume, bench supply): about 0.2 A, read from the supply display, not a peak measurement. The prototype amp is a Class-D TPA3116D2 board on the same 24 V rail, so it is a reasonable guide to typical demand, but its gain and volume control differ from this board's. At that draw one HDR-30-24 (1.5 A) would feed several boards, but confirm on a v1.0 board. The earlier estimate of about 30 W per board was the amp's full-scale limit into 8 ohm, not typical use. Before settling on supply sizes for 16 boards, check with loud bass-heavy material and a test tone. Still to confirm: whether the 0.2 A was the total for both speakers or per speaker (16 boards need about 3.2 A if per board). Trimmer range is 21.6 to 29 V, so set it to 24 V (amp recommended maximum is 26.4 V).
- **Stayed on 4 layers.** A 2-layer test had 4 routing errors and cut the only ground plane with long signal runs.
- **Datasheet fixes (TAS5825M):**
  - PBTL pairing corrected to TI section 10.2.5 (OUT_A+ with OUT_A-, OUT_B- with OUT_B+). The first version would have shorted the output stages.
  - I2C address 0x4C (R_ADR is 0 ohm), the ESPHome default.
  - Bootstrap caps 0.47 uF. PVDD decoupling 100 nF + 10 uF 50 V per pin pair. DVDD 100 nF + 4.7 uF.
- **Review decisions (5):**
  - Reverse-polarity P-FET.
  - Speaker DC detect by divider.
  - PTC fuse.
  - Non-plated mounting holes (four M3 holes, 3.2 mm, at X +/-33, Y +/-27).
  - No microphone or button (option C: leave them off).
- **High-current copper** is drawn as solid pours because the autorouter treats trace widths as a suggestion. PVDD is an inner plane, switch nodes and SPK+ are top pours, SPK- is an inner pour. 9 thermal vias under the amp.
- **Silkscreen:** all labels are stroke text, about 1 mm tall. Bottom labels are mirrored. Reference designators are shown for 16 larger parts only. Board name is "Jarvis Speaker v1.0".
- **Unfitted parts (DNP) on purpose:** C_FF, R_SNB_N, C_SNB_N, C_SNB_P, R_SNB_P. Pads exist for later EMI or transient tuning.
- **Inductor check:** SRP7050TA-100M is fine for 8 ohm. For 4 ohm at full power it is marginal (peaks about 6 to 7 A against a 7.5 A saturation and a 4 A rated current), so cap the volume.
- **Blind vias removed.** Two vias under the amp were blind, which made JLCONE select HDI and blocked Economic PCBA. They are now through vias.

## Manufacturing (JLCPCB)
- Files for the order are in `export/jlcpcb/` (`gerbers.zip`, `BOM.csv`, `CPL.csv`). KiCad 10 export is in `export/kicad-v10/`.
- 14 original part numbers were not in the JLCPCB catalogue and were substituted. All 70 parts have LCSC numbers and match the design. The BOM excludes DNP parts, test points, fiducials and mounting holes.
- **Economic PCBA is not available.** JLCPCB will only place the ESP32 module under Standard PCBA, which needs boards of 70 mm or more per side plus 5 mm edge rails (V-cut). Boards arrive 74 x 62 mm with the rails attached. Decision: accept the rails, do not resize.
- **Bulk caps:** C178549 (EEEFK1H221P) had 5 in stock. For the 5-board run the idle stock from other customers is being bought and used via My Parts Lib. For later runs, EEEFK1H221GP (C343913) is the identical part (only the part number changes).
- **JLCPCB production files reviewed** (`production/`): they match the design. Changes are normal: inner-layer pad removal, V-cut mask clearance, rails and fiducials on the rails.
- **Settings:** FR-4 4 layer 1.6 mm, lead-free HASL, 0.5 oz inner copper, chosen to keep the proof-of-concept cost down. Consider ENIG on a later run. It keeps bare test pads probe-friendly and spares last longer. OSP was considered and not chosen.
- Not HDI. Standard 0.6/0.3 mm through vias and 0.25 mm minimum tracks.
- **JLCPCB SMT polarity query:** they asked to confirm polarity of LED_WIFI, LED_PWR, D_USB, D_PROT and D_TVS. Their placement snapshot matches the design for all five (anode left, cathode right). The gate zener D_ZG also matches (cathode left). Silkscreen already has cathode bars on these parts, so no change was made. When the assembled boards arrive, check the two 0603 LEDs first, since LED cathode marking varies by maker.

## Simulations (`analog-simulations/`)
- `pdn-timing`: PDN stays under 0.8 V until IO17 goes high, PVDD and 3.3 V are stable well before that. The 1.5 ms buck soft-start is an assumption.
- `inrush`: hot-plug into about 440 uF of bulk capacitance.
- `lc-filter-time`: runs in the browser view (square-wave source).
- `lc-filter-acsweep`: needs ngspice. It fails in the browser view, so run it from the CLI with `npx tsci build analog-simulations/lc-filter-acsweep.circuit.tsx --simulation-svgs`.
- tscircuit has no models for the TAS5825M, LMR51420 or ESP32, so these only cover the passive networks.
- Colour previews for all 7 JLCPCB mask colours are in `colours/`.

## Open items and risks
- Prior art: a jumper-wire bench prototype (ESP32 dev board, Adafruit DAC board, DollaTek DC 12-24 V TPA3116D2 100 W mono amp board from Amazon) drove two 8 ohm speakers at 24 V. This custom board (v1.0, TAS5825M) has not been received or tested, and the schematic has had no independent review. The prototype amp is a TPA3116D2, not the TAS5825M. Both are Class-D on 24 V, but the gain, volume control and idle current differ, so measure v1.0 before trusting the prototype's current figure. Re-check the PBTL wiring, PDN timing and the unfitted-part options on first power-up.
- Firmware has never run on the board. The `tas58xx` component sequences PDN for you, but the amp needs at least 5 ms between PDN high and the I2S clocks starting. Check with a scope on PDN and LRCLK. Also check the first-boot behaviour of the WiFi LED, the speaker-terminal voltage check and the amp deep sleep.
- Enclosure has not been printed since the clip-together redesign. Print `board_dummy.stl` and the tray first, then the lid (see the enclosure section).
- Buck PFM versus forced-PWM question is still open (noted in the code next to U_BUCK).
- The KiCad export still carries the old part numbers in its fields. Re-export if you want them updated.
- 14 cosmetic silkscreen overlaps remain in KiCad DRC (between stock outlines).
- Five long track segments appear after the last re-route (the T37 reply was cut off, so check this one in the 3D and PCB views).

## Enclosure (`enclosure/`)
- **Status:** the third design (flush lid) is built, fit-checked and committed. Versions 1 (screws) and 2 (clip-together, inset lid) were printed and reviewed. Version 3 has not been printed, so snap strength, tongue stiffness, the USB plate and the clearances are untested. CadQuery source `enclosure/enclosure.py` (`pip install cadquery`), STL and STEP files, previews and a README with print settings. FDM (PETG) on the Bambu X1C with a 0.2 mm nozzle at 0.1 mm layers (Standard preset, layer height raised from 0.08 mm; the first plate, including the board dummy and the tray inlay, sliced to about 16.3 h). The resin printer is not suited to the snap arms and posts.
- **Design:** two parts, 79.5 x 67.5 x 22.5 mm plus ears.
  - Tray: floor, four 2.4 mm walls, four board posts with 2.7 mm locating pins, rounded mounting ears. Top outer edge radius 1.7 mm, bottom 1.2 mm, 0.3 mm lead-in chamfer inside the rim. The rim keeps a flat top: fillet plus chamfer have to stay well under the 2.4 mm wall.
  - Lid: a 3.2 mm plate, flush with the top of the walls, with six in-plane spring arms (12 mm) that hook into wall windows and a pry notch in the middle of the top edge. The front arm is mirrored so its window sits between the SPEAKER and POWER IN lettering. Posts under the plate press the board onto the tray posts.
  - RST and BOOT are flexible tongues in the lid (1.0 mm thick, 2.0 mm corner radius) with plungers. LED light blocks, three vent slots over the amp, roof windows over the four WAGO push buttons (5.6 x 5.4 mm, centred on Y -24.4, X offset -0.1 from the pole centres).
  - Front wall: one window per WAGO terminal, 10.2 x 5.4 mm, sized to the two wire entries in the STEP model (4.0 x 4.2 mm holes, 5 mm apart, centred 0.8 mm to the right of the pins).
  - USB-C: a 12.0 x 6.5 mm pocket (the plug overmould size, set `USB_PLUG` to your cable) closed at the bottom by a 0.45 mm plate with a 9.4 x 3.8 mm socket opening. The plate sits 0.13 mm in front of the receptacle (face at X -36.55), so the plug ends up about 0.6 mm short of fully home. Thin the plate if it won't mate.
  - Two pillars under the WAGO terminals stop the board flexing when a button is pressed.
- **Labels:** all recessed, with flush inlay parts for a second colour. Tray (0.8 mm deep, all below the top bevel): SPEAKER, POWER IN, +/- under the real wire entries, USB, and the bolt and WiFi icons side by side on the left wall. Lid (0.4 mm deep): +/- by the WAGO buttons and RST/BOOT names with arrows. In Bambu Studio, import the body and its inlay together as one multi-part object (`tray.stl` + `tray_inlay.stl`, `lid_print.stl` + `lid_print_inlay.stl`) and give the inlay the second filament. Not tested in Bambu Studio.
- **Print tolerances:** printed holes come out 0.2 to 0.3 mm small and pins fat. The 3.0 mm pins did not fit the 3.2 mm dummy holes. Pins are now 2.7 mm, the dummy holes are drawn 0.3 mm larger (`DUMMY_HOLE_COMP`), and the lid plate gap went from 0.15 to 0.25 mm. Measure the printed pin and hole with calipers before tuning further.
- **Board fit model:** `stl/board_dummy.stl` is the PCB slab with the parts as boxes and the real WAGO terminals, no underside pins. Print it first.
- **Fit check:** `enclosure.py` tests component bounding boxes (`keepout.json`, generated from `tsci export -f glb`) against both parts, and checks that the wire entries, button caps and USB plug path stay open. Currently clear. Regenerate `keepout.json` if the board layout changes.
- **WAGO orientation:** in `cad/235-402_331-000.step` the wire holes are on the +x face, 7.1 mm from the pin centre. The wire face sits flush with the board edge at Y -31 and the push buttons span Y -26.4 to -22.4. The first lid had its button windows centred on Y -25.0, which clipped the buttons by 0.1 mm.
- **Open:** stepped lower roof (needs supports), strain relief for the wires, mounting method beyond the two ears, the LED icons are 1 to 1.6 mm off their LED's exact position because the LEDs are only 2.5 mm apart, and the USB overmould size is assumed.

## Firmware (`esphome/jarvis-speaker.yaml`)
- Written for this board, not adapted from the prototype's PCM5122 setup. Needs ESPHome 2026.11 or newer. Validated with `esphome config` and a full compile on 2026.11.0b3 (about 1.4 MB firmware). It has not run on hardware.
- Pins: I2C SDA GPIO8 and SCL GPIO9, I2S BCLK GPIO14, LRCLK GPIO15, DOUT GPIO16, amp PDN GPIO17, amp FAULT GPIO18, supply sense GPIO4, speaker DC detect GPIO5, status LED GPIO21, BOOT button GPIO0.
- Amp: `tas58xx` model tas5825m, PBTL, `mixer_mode: mono`, address 0x4C, analog gain -2 dB (29.5 V peak at 0 dB, so -2 dB suits a 24 V rail), digital volume -60 to 0 dB. `fault_output: gpio0` is required because FAULT is on the amp's GPIO0 (the default is GPIO1, not connected).
- I2S sends full stereo and the amp mixes it down. The I2S speaker timeout is 2 s so the clock stops when idle and the amp outputs go Hi-Z.
- The amp goes into deep sleep 2 s after playback stops, and is activated from the media player. Activation is blocked when voltage is found on the speaker terminals.
- Speaker voltage check: the divider on IO5 reads (V+ + V-)/12. An active amp drives both legs to about half the supply, so the check only runs while the amp is asleep (outputs off). Above 6 V on the summed legs counts as a fault.
- WiFi LED (GPIO21): flashes while searching for WiFi, solid when connected, slow pulse if not connected after 30 s (`wifi_search_timeout`). It replaces ESPHome's `status_led`, which stays off when healthy. It runs on PWM (ledc) and is hidden from Home Assistant.
- Supply sense on IO4 reads the 100k/10k divider (x11). Alert above 26.4 V.
- Things the old prototype config had that are gone: the mute GPIO and switch (the amp has no mute pin, and PDN handles power), `timeout: never` on the I2S speaker, the ESP32 WROVER board settings and chip revision options.
- Not exposed: `modulation` (1SPW) is left at the default BD mode. The inductor sizing assumed BD mode at 384 kHz. Try 1SPW only after measuring amp temperature on a real board.
- The board has no spare GPIOs broken out, so extra inputs and outputs need a revision.
- Prototype fallback AP password was in the old YAML. It is now `fallback_ap_password` in secrets. Change the old one if the device is still in use.

## Tooling
- tscircuit: `npm install -g tscircuit` for the `tsci` command. `tsci dev` for the browser view, `tsci build` to check the board.
- ESPHome 2026.11 or newer (beta at the time of writing) for the `tas58xx` switch, select and `fault_output` options. Copy `esphome/jarvis-speaker.yaml` to your ESPHome Builder folder and fill in `esphome/secrets.example.yaml`.
- CadQuery for the enclosure (`python enclosure/enclosure.py`). The model uses `board.glb` exported from the design for the component heights.

## Repository and publishing
- **GitHub:** `https://github.com/bighair/jarvis-speaker` (branch `main`). Commits are authored as `bighair <mjobobs@gmail.com>`. Pushing needs a personal access token as the password, or SSH. Visibility is set on GitHub (Settings, General, Danger Zone).
- **Tracked in git:** the design, `imports/`, `lib/`, `analog-simulations/`, `colours/`, `esphome/`, `enclosure/` (source, STL, STEP, previews), `cad/` (WAGO files only), `README.md`, `PROJECT_NOTES.md`, `COMPONENTS.md` and `.kiro/steering/project.md`.
- **Not tracked (`.gitignore`):** `export/`, `production/`, `cad/tas5825m.pdf`, `esphome/secrets.yaml`, `.agents/`, `.claude/`, `dist/`, `node_modules/`, `.tscircuit/`, `__snapshots__/` (generated by `tsci snapshot`).
- **tscircuit package:** `jarvis-speaker`, currently version 1.0.1. The package page description comes from `package.json` on `tsci push`.
- **Publishing workflow:**
  1. Move `export/`, `production/` and `cad/tas5825m.pdf` to `~/Kiro_Projects/jarvis-speaker-private/`, because `tsci push` ignores `.gitignore` and would upload them.
  2. Run `npx tsci push`, picking Private at the prompt if you don't want the design public.
  3. Move the files back.
  4. `tsci push` bumps the version in `package.json`. Commit that change and run `git push`.
- Keep `cad/235-402_331-000.step`. The WAGO component loads it and the build fails without it.
- **GitHub link on tscircuit** (untested): `npx tsci registry packages update --package-name <user>/jarvis-speaker --github-repo bighair/jarvis-speaker`. It needs the tscircuit GitHub App installed on the repo and may return `403 repository_not_accessible`. It's not known whether it removes the need for `tsci push`.
- **Kiro context:** chat history lives in `~/.kiro/sessions/` and is keyed by folder path, so it doesn't follow a rename. Old session: `~/.kiro/sessions/2d5448477bceefc4/` (path `smart-speaker-adapter`). The steering file and these notes are the project's own record. Ask Kiro to update these notes at the end of each working session.
- The folder `analogusimulations/` was renamed `analog-simulations/`.
