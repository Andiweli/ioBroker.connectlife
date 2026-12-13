<img src="admin/connectlife.svg" width="160" alt="ConnectLife Cloud icon">

# ConnectLife Cloud for ioBroker

![Version](https://img.shields.io/github/package-json/v/Andiweli/ioBroker.connectlife?label=version)
![AI Assisted Coding](https://img.shields.io/badge/AI-Assisted%20Coding-white)
[![Support via PayPal](https://img.shields.io/badge/Support%20via-PayPal-0070BA?logo=paypal\&logoColor=white)](https://paypal.me/andiweli)


[Deutsche Dokumentation](README_DE.md)

> [!NOTE]
> Experimental, unofficial ioBroker adapter for the ConnectLife Cloud. It has been tested with Hisense air conditioners, a Hisense refrigerator and a Gorenje washer-dryer. Manufacturer information is available on the [Hisense website](https://global.hisense.com/).
> Accounts created exclusively through Google, Apple or Microsoft sign-in are not currently supported. The adapter requires a ConnectLife email address and password.

## Requirements

- Node.js 22 or 24
- js-controller 6.0.11 or newer
- Admin 7.6.20 or newer
- A ConnectLife account with an email address and ConnectLife password

## Supported devices

| Device | ConnectLife type | What the adapter provides |
|---|---|---|
| Air conditioner | e.g. `009` | Control: power, target temperature, mode, fan speed, silent, turbo, eco, swing |
| Washing machine / washer-dryer | `025` | Read-only status: program, phase, remaining time, progress, end time, temperature, spin speed, energy and water consumption |
| Refrigerator | `026` | Control: target temperatures, super cool, super freeze, eco, holiday mode. Status: temperatures, humidity, door and over-temperature alarms |
| Other ConnectLife devices | – | All original properties as raw states below `raw` |

## Features

- ConnectLife login via Gigya and OAuth with refresh tokens
- Encrypted storage of the login session, so adapter restarts and updates do not trigger new full account logins
- Login rate-limit handling with exponential backoff and a visible next retry time
- Automatic discovery of all devices registered in the account and periodic polling
- Friendly, typed states for air conditioners, washing machines and refrigerators
- Optional raw states for every original property, optionally writable
- Connection and error states below `info`
- Automatic retries after temporary cloud errors and `randStr check fail` responses

## Screenshots

<div align="center">
<img width="70%" height="70%" alt="settings" src="https://github.com/user-attachments/assets/caca779c-e807-4f31-adb0-7c1ea0ce0aa3" />

<img width="70%" height="70%" alt="objects" src="https://github.com/user-attachments/assets/c161c60b-ec0d-4620-85db-8834ac2388bd" />
</div>

## Installation through ioBroker

Enable expert mode in the ioBroker Admin interface and select **Install adapter from custom URL**.

GitHub URL:

```text
https://github.com/Andiweli/ioBroker.connectlife
```

Open the created instance and enter the ConnectLife email address and password. Updates are installed the same way.

## Air conditioners

Writable states below `devices.<device>.controls`:

| State | Meaning |
|---|---|
| `power` | On/off |
| `targetTemperature` | Target temperature in °C |
| `mode` | Operating mode: fan, heat, cool, dry, auto |
| `fanSpeed` | Fan speed: auto, super low, low, medium, high, super high |
| `silent` | Silent mode |
| `turbo` | Turbo mode |
| `eco` | Eco mode |
| `horizontalSwing` | Horizontal swing: straight, right, both sides, swing, left |
| `verticalSwing` | Vertical swing |

## Washing machines and washer-dryers

Tested with a Gorenje washer-dryer (WDG39014, device type `025`). The adapter creates the following **read-only** states below `devices.<device>.controls`:

| State | Meaning |
|---|---|
| `running` | Program is running |
| `finished` | Program finished, laundry not yet removed (resets when the door is opened) |
| `statusText` | Readable status in the system language: Standby, Wash, Rinse, Spin, Dry, Finished, Error (with error text) |
| `machineStatus` | Machine status |
| `programId` | Selected program |
| `programPhase` | Current program phase |
| `remainingTime` | Remaining time in minutes |
| `totalTime` | Total program time in minutes |
| `progress` | Program progress in % |
| `endTime` | Estimated end time (HH:MM), empty when not running |
| `temperatureLevel` | Wash temperature level (e.g. 4 = 40 °C) |
| `spinSpeed` | Spin speed in rpm |
| `rinseCount` | Number of rinses |
| `doorStatus` | Door lock status |
| `childLock` | Child lock active |
| `errorCode` | Error code |
| `energyConsumption` | Energy consumption of the current cycle in kWh |
| `waterConsumption` | Water consumption of the current cycle in litres |

ConnectLife does not document the code values. Known codes are shown as text (in German or English, depending on the system language); unknown codes are shown as numbers:

- `machineStatus`: 0 = finished, 1 = standby, 2 = running, 4 = error
- `programPhase`: 3 = wash, 4 = rinse, 7 = spin, 8 = dry, 10 = finished (only meaningful while a program is running or finished)
- `doorStatus`: 1 = unlocked, 3 = locked
- `errorCode`: 0 = no error, 13 = door open
- `programId`: 1 = cotton drying, 2 = synthetics drying, 4 = refresh, 5 = extra hygiene, 6 = drum clean, 7 = cotton, 8 = synthetics, 9 = Eco 40-60, 10 = wool, 11 = quick wash + dry, 14 = spin, 16 = baby, 20 = rinse + spin, 41 = Power 49', 49 = daily wash
- `temperatureLevel`: wash temperature in steps of 10 °C (e.g. 4 = 40 °C, 6 = 60 °C)

Further programs will be added as they are identified. These states cannot be written; remote control of washing machines is intentionally not supported.

## Refrigerators

Tested with a Hisense BCD-560WP2BWF1 (device type `026`). States are only created for features the appliance reports, and temperature limits are taken from the appliance.

Writable states below `devices.<device>.controls`:

| State | Meaning |
|---|---|
| `fridgeTargetTemperature` | Fridge target temperature in °C |
| `freezerTargetTemperature` | Freezer target temperature in °C |
| `variableZoneTargetTemperature` | Variable zone target temperature in °C |
| `superCool` | Super cool |
| `superFreeze` | Super freeze |
| `eco` | Eco mode |
| `holiday` | Holiday mode |

Read-only states below `devices.<device>.status`:

| State | Meaning |
|---|---|
| `fridgeTemperature`, `freezerTemperature`, `variableZoneTemperature` | Current compartment temperatures in °C |
| `ambientTemperature`, `ambientHumidity` | Ambient temperature in °C and humidity in % |
| `fridgeDoorAlarm`, `freezerDoorAlarm`, `variableZoneDoorAlarm` | Door open alarms |
| `fridgeOverTemperatureAlarm`, `freezerOverTemperatureAlarm`, `variableZoneOverTemperatureAlarm` | Over-temperature alarms |

## Login rate limits

ConnectLife may temporarily reject full account logins when too many login attempts occur. During this period the instance remains yellow, `info.connection` is `false`, and the adapter writes the reason and scheduled retry time to `info.lastError` and `info.nextRetry`.

Leave the adapter running so its exponential backoff can control the retries. After a successful login, `info.connection` becomes `true` and both retry states are cleared.

The adapter stores its login session (OAuth tokens and an active login backoff) encrypted in `info.session`. After a restart or update it continues with the stored session instead of performing a new full account login, and an active backoff is respected. The session is only reused for the same ConnectLife login; to force a fresh login, delete the value of `info.session` and restart the instance.

## Raw properties

When **Create raw property states** is enabled, the adapter stores all original properties returned by ConnectLife below `devices.<device>.raw`.

When **Allow writes to unknown raw properties (advanced)** is enabled, these original properties can be sent directly to the ConnectLife Cloud. This is primarily intended for testing functions that do not yet have a dedicated state. Not every raw property is writable, and invalid values may be rejected by the cloud or device. Keep this option disabled for normal operation.

## Object structure

```text
connectlife.0
├── info
│   ├── connection      cloud connection
│   ├── lastUpdate      last successful update
│   ├── lastError       last error message
│   ├── nextRetry       next login attempt during a rate limit
│   └── session         encrypted login session
└── devices
    └── DEVICE
        ├── info        name, room, type, online
        ├── status      read-only values and complete status JSON
        ├── controls    friendly states (writable unless marked read-only)
        └── raw         original ConnectLife properties (optional)
```

## Important notice

The ConnectLife interface used by this adapter is unofficial and reverse-engineered. Endpoints, keys, properties or the login flow may change without notice.

This adapter was developed with AI assistance and is available at https://github.com/Andiweli/ioBroker.connectlife

Based in part on https://github.com/Bilan/connectlife-api-connector. Thanks to [@AlanSRU](https://github.com/AlanSRU) for the refrigerator support and the login fix.

## Not yet included

- Energy statistics and consumption history
- Publication in the official ioBroker adapter repository

## Changelog

### 0.4.0 (2026-12-13)

- Added washing machine and washer-dryer support (device type `025`): read-only states for program, phase, status text, remaining time, progress, end time, temperature, spin speed, child lock, error code, energy and water consumption, with readable texts for known codes.
- Added refrigerator support (device type `026`) with target temperatures, super cool, super freeze, eco and holiday mode, plus compartment temperatures and alarms (by @AlanSRU).
- Fixed ConnectLife logins failing with `403048 Api rate limit exceeded` by no longer sending a hard-coded Gigya `gmid` shared by all installations (by @AlanSRU).
- The login session is stored encrypted in `info.session`, so restarts and updates no longer cause full account logins and login rate limits.
- Writes to read-only states are no longer forwarded to the ConnectLife Cloud.
- Updated dependencies and test tooling.

### 0.3.1 (2026-08-06)

- Fixed all reported ESLint/Prettier formatting errors so package and integration tests can run.
- Aligned check and deploy jobs with Node.js 24 while retaining Node.js 22 runtime support and tests.
- Corrected `io-package.json` metadata for the current schema and updated Axios.
- Improved adapter-update startup behavior by marking the cloud connection active immediately after a successful device-list request.
- Kept individual device-synchronization errors separate from the cloud connection state and added one automatic fast initial retry.
- Added explicit startup logging and top-level initialization error handling.
- Documented runtime requirements and ConnectLife login-rate-limit behavior.

### 0.3.0 (2026-08-05)

- Updated the minimum runtime to Node.js 22 and refreshed ioBroker/release dependencies.
- Reworked CI into sequential check, adapter-test and tag-only deploy jobs.
- Integrated rate-limit scheduling directly into the adapter and removed the temporary wrapper entry point.
- Replaced plain Node.js timers with adapter-managed timers.
- Completed responsive JSONConfig sizing and translated all admin texts.
- Added repository-checker maintenance files and settings.

### 0.2.3 (2026-08-04)

- Scheduled rate-limit retries without blocking adapter startup.
- Added `info.nextRetry`.

### 0.2.1 (2026-08-04)

- Added OAuth refresh-token handling and exponential login backoff.

### 0.2.0 (2026-08-04)

- Modernized the adapter structure, protected credentials, JSONConfig i18n and standard tests.

## ❤️ Support

If you enjoy this project and would like to support my work, you can make a small contribution via PayPal.

Your support helps me spend more time maintaining existing projects, fixing bugs, improving compatibility, and working on new features.

[![Support via PayPal](https://img.shields.io/badge/Support%20via-PayPal-0070BA?logo=paypal\&logoColor=white)](https://paypal.me/andiweli)

Thank you for your support!

## License

MIT License

Copyright (c) 2026 Andreas Stürmer
