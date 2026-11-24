# Jarvis Speaker project brief

tscircuit PCB project: a 74 x 62 mm, 4-layer board that turns a passive speaker into a smart speaker. 24 V DC in, ESP32-S3 (ESPHome + Sendspin), TAS5825M mono PBTL Class-D amp, one board per speaker (about 16 planned). The folder was previously named `smart-speaker-adapter`.

## Read first
- `PROJECT_NOTES.md`: architecture, decisions and the reasons for them, JLCPCB order status, simulations, open items. Read it before suggesting design changes, and update it when a decision changes.
- `index.circuit.tsx`: the design, which is the source of truth. Helpers are in `lib/` and the real part footprints and 3D models are in `imports/`.
- `COMPONENTS.md`: plain-language list of every part and what it does. Update it in the same change whenever a part is added, removed, renamed or changes value.

## Other parts of the project
- `esphome/jarvis-speaker.yaml`: firmware for this board (needs ESPHome 2026.11 or newer). Validate with `esphome config` after edits. Pin numbers must match `index.circuit.tsx`.
- `enclosure/enclosure.py`: CadQuery model of the case. Run `uv run --python 3.12 --with cadquery --with shapely python enclosure.py` in `enclosure/` after changing it (CadQuery isn't installed globally), and `previews.py` to refresh the renders, and regenerate `keepout.json` if the board layout moves parts. Keep the fit check clear.

## Working rules
- Run `npm run typecheck` and a `tsci build` after design changes. Report shorts, placement and netlist errors.
- Do not change the PBTL output pairing, the I2C address (0x4C) or the PDN pull-down without checking the TAS5825M datasheet (`cad/tas5825m.pdf`, local only and not in git).
- Keep silkscreen text as `StrokeText` at about 1 mm height. Keep it clear of pads, holes, vias and the board edge.
- Use through vias only. Blind vias make JLCONE select HDI and block Economic PCBA.
- Treat `export/` and `production/` as generated or order files. They are not tracked in git. Regenerate them rather than editing by hand. Gerbers, BOM and CPL must match the design.
- Keep BOM, CPL and the LCSC part numbers in `index.circuit.tsx` in sync.
- Browser-view simulations in `analog-simulations/` must use the built-in simulator. A file that sets `spiceEngine="ngspice"` shows nothing in the browser.
- Ask before publishing. Never push `export/`, `production/` or `cad/tas5825m.pdf` to tscircuit or GitHub.
