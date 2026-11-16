import * as React from "react"
import { systemblock } from "tscircuit"
/**
 * System block diagram for Jarvis Speaker v1.0 (shown in the "System" tab).
 * Blocks only describe the design; they create no copper, nets or BOM lines.
 * pcbComponentName(s) link each block to the real parts on the board.
 */
const S = "signal" as const
const P = "power" as const

export const SystemDiagram = () => (
  <systemblock.page
    name="jarvis_speaker"
    displayName="Jarvis Speaker v1.0"
    description="24 V DC in, ESP32-S3 (ESPHome + Sendspin) streaming audio over Wi-Fi to a TAS5825M Class-D amp in mono PBTL, driving one passive speaker."
    direction="right"
  >
    {/* Off-board items */}
    <systemblock.component name="psu" displayName="24 V PSU (off-board)" description="Mean Well HDR-30-24 or similar, shared by several boards" />
    <systemblock.component name="speaker" displayName="Passive speaker (off-board)" description="4-8 ohm" />
    <systemblock.component name="host" displayName="PC / USB (off-board)" description="Flashing and logs only; does not power the amp" />
    <systemblock.component name="wifi" displayName="Wi-Fi / Sendspin server (off-board)" description="Home Assistant / Music Assistant" />

    <systemblock.group name="power_entry" displayName="Power entry" description="Protection between the 24 V cable and PVDD">
      <systemblock.component name="j_pwr" displayName="24 V DC IN" description="WAGO 235-402 push-in terminal" pcbComponentName="J_PWR" />
      <systemblock.component name="ptc" displayName="PTC fuse 1.5 A" description="1812L150/33GR, resettable" pcbComponentName="F1" />
      <systemblock.component name="rev" displayName="Reverse-polarity P-FET" description="AO4485 with 15 V gate zener" pcbComponentNames={["Q_REV", "D_ZG", "R_QG"]} />
      <systemblock.component name="filter" displayName="Ferrite + TVS" description="BLM41PG600 bead, SMBJ24A clamp" pcbComponentNames={["FB1", "D_TVS"]} />
      <systemblock.component name="pvdd" displayName="PVDD 24 V bus" description="2 x 220 uF bulk + 10 uF/100 nF at the amp" pcbComponentNames={["C_PVDD_BULK1", "C_PVDD_BULK2"]} />
    </systemblock.group>

    <systemblock.group name="logic_power" displayName="3.3 V supply">
      <systemblock.component name="oring" displayName="Diode OR" description="SS34 x2: buck runs from PVDD or USB VBUS" pcbComponentNames={["D_PROT", "D_USB"]} />
      <systemblock.component name="buck" displayName="3.3 V buck" description="LMR51420, 2 A" pcbComponentNames={["U_BUCK", "L_BUCK"]} />
    </systemblock.group>

    <systemblock.group name="usb" displayName="USB">
      <systemblock.component name="j_usb" displayName="USB-C" description="TYPE-C-31-M-12, 5.1k CC pull-downs" pcbComponentName="J_USB" />
      <systemblock.component name="esd" displayName="USB ESD" description="USBLC6-2SC6" pcbComponentName="U_ESD" />
    </systemblock.group>

    <systemblock.group name="control" displayName="Controller">
      <systemblock.component name="esp32" displayName="ESP32-S3-WROOM-1" description="N16R8, ESPHome + Sendspin" pcbComponentName="U_ESP32" />
      <systemblock.component name="ui" displayName="Buttons + LEDs" description="BOOT/RST buttons, Wi-Fi status LED, PVDD power LED" pcbComponentNames={["SW_BOOT", "SW_RST", "LED_WIFI", "LED_PWR"]} />
      <systemblock.component name="sense" displayName="Monitoring" description="Divider from PVDD to IO4; DC detect from both speaker legs to IO5" pcbComponentNames={["R_VSENSE_TOP", "R_VSENSE_BOT", "R_DET_P", "R_DET_N", "R_DET_B"]} />
    </systemblock.group>

    <systemblock.group name="audio" displayName="Audio output">
      <systemblock.component name="amp" displayName="TAS5825M Class-D amp" description="Mono PBTL, I2C address 0x4C" pcbComponentName="U_AMP" />
      <systemblock.component name="lc" displayName="Output LC filter" description="10 uH + 0.68 uF per leg" pcbComponentNames={["L_SPK_P", "L_SPK_N", "C_SPK_P", "C_SPK_N"]} />
      <systemblock.component name="j_spk" displayName="SPEAKER OUT" description="WAGO 235-402 push-in terminal" pcbComponentName="J_SPK" />
    </systemblock.group>

    {/* Main power and audio path, in signal-flow order */}
    <systemblock.connection from="psu" to="j_pwr" label="24 V" kind={P} />
    <systemblock.connection from="j_pwr" to="ptc" kind={P} />
    <systemblock.connection from="ptc" to="rev" kind={P} />
    <systemblock.connection from="rev" to="filter" kind={P} />
    <systemblock.connection from="filter" to="pvdd" kind={P} />
    <systemblock.connection from="pvdd" to="oring" label="24 V" kind={P} />
    <systemblock.connection from="oring" to="buck" kind={P} />
    <systemblock.connection from="buck" to="esp32" label="3.3 V" kind={P} />
    <systemblock.connection from="esp32" to="amp" label="I2S + I2C + PDN" />
    <systemblock.connection from="amp" to="lc" label="PBTL PWM" />
    <systemblock.connection from="lc" to="j_spk" label="SPK+ / SPK-" />
    <systemblock.connection from="j_spk" to="speaker" />

    {/* Secondary links */}
    <systemblock.connection from="pvdd" to="amp" label="PVDD 24 V" kind={P} />
    <systemblock.connection from="buck" to="amp" label="DVDD 3.3 V" kind={P} />
    <systemblock.connection from="amp" to="esp32" label="FAULT" />
    <systemblock.connection from="wifi" to="esp32" label="Wi-Fi audio" direction="both" lineStyle="dashed" />
    <systemblock.connection from="host" to="j_usb" label="USB" direction="both" />
    <systemblock.connection from="j_usb" to="esd" label="D+ / D-" direction="both" />
    <systemblock.connection from="esd" to="esp32" label="USB (IO19/20)" direction="both" />
    <systemblock.connection from="j_usb" to="oring" label="VBUS 5 V" kind={P} />
    <systemblock.connection from="ui" to="esp32" label="BOOT / EN / LED" direction="both" />
    <systemblock.connection from="sense" to="esp32" label="ADC (IO4, IO5)" />
  </systemblock.page>
)
