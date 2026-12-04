# Jarvis Speaker v1.0 bring-up and test checklist

Tests to prove the v1.0 board beyond normal listening. Tick each one off and fill in the result, the board and the date. Record anything that changes a design or firmware decision in `PROJECT_NOTES.md` as well.

**Boards:** K = kitchen, G = garden room. Add a letter for each new board.

**Safety:** both speaker terminals are driven (PBTL). Never connect SPK+ or SPK- to ground, to a scope ground clip or to the other board. Measure speaker voltage across SPK+ and SPK- only.

**Test points:** TP_24V, TP_3V3 and TP_GND1 are on the top side near the bottom centre. TP_TX, TP_RX and TP_GND2 are beside the ESP32.

**Test tones:** `tone_100hz_-10dbfs.wav` and `tone_100hz_-20dbfs.wav` (100 Hz sine, both channels, 30 s). Put them in Home Assistant's `config/www/` folder and play them straight to the board's media player at volume 1.0 with `media_player.play_media` (`http://<HA>:8123/local/<file>`). Don't play them through Music Assistant, because its loudness normalisation changes the level.

## Done

- [X] **Flash, WiFi and Home Assistant.** K, G (30 Nov 2026). Both flash, join WiFi and show in Home Assistant. WiFi and power LEDs behave as expected.
- [X] **Sendspin playback.** K, G (30 Nov 2026). Both show up as Sendspin clients. Audio clear, good volume.
- [X] **Music at full volume.** K + G on one bench supply (30 Nov 2026). About 6 W total peak on the supply display, so about 3 W per board.
- [X] **Tone power.** K, G (30 Nov 2026). Supply power at -20 / -10 dBFS: K 1.992 / 4.464 W, G 1.944 / 3.648 W. Baseline while playing about 1.75 W per board. The -10 dBFS tone adds 2.7 W (K) and 1.9 W (G), against about 4 W expected for 8 ohm. The difference fits the speakers' impedance at 100 Hz (about 11 and 16 ohm).
- [X] **Firmware fixes after first use.** K (30 Nov 2026). No clock-fault blips on the FAULT pin at playback start and stop, no false speaker-terminal voltage after playback stops, and no flash_chip warning at boot.

## 1. Quick checks (multimeter)

- [X] **1.1 Amp gain.** Play the -10 dBFS tone. Meter on AC volts across SPK+ and SPK-.
  Pass: about 5.2 V RMS (confirms the -2 dB analog gain, whatever the speaker).
  Result: K shows 5.22 V RMS across the SPK outputs when playing the -10 dBFS tlone a volume
- [X] **1.2 Supply voltage sensor.** Compare Home Assistant's "Supply Voltage" with a meter on TP_24V to TP_GND1.
  Pass: within about 0.5 V. If further out, add a calibration filter to the YAML.
  Result (meter / HA): K shows 23.9 on both H and meter, supply is nominally at 24 V
- [X] **1.3 3.3 V rail.** Meter on TP_3V3 to TP_GND1, idle and while playing loud.
  Pass: 3.2 to 3.4 V both times.
  Result (idle / loud): K shows 3.3 V when idle and 3.2 V when playing at full volume.
- [X] **1.4 Draw with nothing playing.** Wait at least 2 s after playback stops (amp in deep sleep), then read the supply.
  Expected: about 0.5 W per board. This is the always-on load for the whole house.
  Result: With K + G on the same supply they're drawing about 1 W so this would be 0.5 W per board.

- [X] **1.5 Mixer mode.** Play `mixer_test_L300hz_R600hz.wav` (left channel 300 Hz, right channel 600 Hz, -20 dBFS, 20 s) as media, not as an announcement, which is mono. Switch "Amplifier Mixer Mode" while it plays.
  Pass: Mono = both notes together (a chord). Left = the low note only. Right = the high note only, an octave up. Optional with a meter on AC volts across SPK+ and SPK-: Left and Right each read about 1.65 V RMS. Mono reads about 1.2 V RMS, because it mixes each channel in at half level (-6 dB) and the two tones add to 1.4 times one of them.
  Result: K (4 Dec 2026). Mono played both notes as a chord, Left only the low note, Right only the high note.
- [X] **1.6 Mixer mode survives a restart.** Set Left, press "Restart Button", play the test file again. Then set it back to Mono.
  Pass: still Left after the restart (low note only).
  Result: pass (4 Dec 2026), with the mixer-mode persistence fix in the firmware.

## 2. Protection

- [X] **2.1 Reverse polarity.** Bench supply at 5 V with a 50 mA current limit, connected backwards to the power terminal. Then the same at 24 V, still current-limited. Then connect it the right way round.
  Pass: almost no current reversed, board dead, then runs normally the right way round (Q_REV works).
  **Raise the current limit again (1.5 A or more) before playing audio.** A board on WiFi draws about 20 mA at 24 V, so it boots under a 50 mA limit, but playback needs about 75 mA or more. The supply then drops into current limiting and the ESP32 resets on every play.
  Result: K drew no current wired the wrong way round at either 5 or 24 V. Worked again when wired the right way round.
- [ ] **2.2 Speaker terminal detect.** Disconnect the speaker, amp asleep. 9 V battery: negative to TP_GND1, positive to SPK+. Then try to start playback.
  Pass: "Speaker Terminal Voltage" turns on within a few seconds and the log shows "Voltage present on the speaker terminals. Amp not activated." It turns off again after the battery is removed.
  Result:
- [ ] **2.3 USB only.** Power from a laptop USB port, no 24 V. Leave it on WiFi for 30 minutes and watch Uptime. The 3.3 V converter sees about 4.5 V here, close to its minimum input.
  Pass: no resets.
  Result:
- [ ] **2.4 Swapping supplies while running.** Board running on USB, plug in 24 V, unplug USB. Then the reverse.
  Pass: no reboots (check Uptime).
  Result:

## 3. Under load

- [ ] **3.1 Heat.** Board in the printed enclosure, loud bass-heavy music for 1 hour. Watch the amp over-temperature warnings in Home Assistant. With an IR thermometer, measure the amp, L_SPK_P and L_SPK_N.
  Pass: no warnings, amp below about 80 °C. Decides whether to try 1SPW modulation.
  Result (amp / inductors / warnings):
- [ ] **3.2 WiFi under load.** Compare "WiFi Signal" idle and while playing loud.
  Pass: a drop of a few dB at most, no audio dropouts.
  Result (idle / loud):
- [ ] **3.3 Hot plug.** Plug a board into the live 24 V supply several times. Use the Mean Well if possible, because a bench supply's current limit softens the surge.
  Pass: boots every time, F1 never trips.
  Result:
- [ ] **3.4 Loud bass, worst case for the supply.** Most bass-heavy track at full volume on every board on one supply. Watch the supply's peak reading.
  Pass: stays under about 6 W per board, the sizing budget in `PROJECT_NOTES.md`.
  Result:

## 4. Over time

- [X] **4.1 Soak test.** Both boards for 24 to 48 hours, mostly idle with some Sendspin group playback.
  Pass: no unexpected Uptime resets, speakers stay in sync.
  Result: K + G powered for a week with regular playback across them individually and grouped. No unexpected resets, sync works fine. Tried with speakers in mono and in "Left" and "Right" mode.
- [X] **4.2 Recovery.** Restart Home Assistant, then reboot the WiFi router.
  Pass: both boards come back by themselves and play.
  Result: Multiple reboots, wifi drop outs and host system reboots too. Each time the boards came back and re-joined the network and kept playing.
- [ ] **4.3 Noise and pops.** Silence at full volume, ear close to the speaker. Then listen while the amp wakes and sleeps.
  Pass: no audible hiss or hum at normal listening distance, no loud clicks.
  Result:

## 5. Optional

- [ ] **5.1 Output short.** Low volume only. Briefly short SPK+ to SPK-.
  Pass: "Amplifier Over Current" turns on, and "Amplifier Clear Faults" recovers the output. The amp is designed to survive this, but there are only five boards.
  Result:
- [ ] **5.2 PDN timing.** Scope on PDN (IO17) and LRCLK.
  Pass: at least 5 ms from PDN high to the I2S clocks starting.
  Result:
- [ ] **5.3 4 ohm speaker.** Only if one will be used. Watch heat and the current-limit warnings at high volume. The filter inductors are marginal at full power into 4 ohm.
  Result:
