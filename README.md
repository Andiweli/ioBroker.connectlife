<img src="admin/connectlife.svg" width="160" alt="ConnectLife Cloud icon">

# ConnectLife Cloud for ioBroker

![Version](https://img.shields.io/github/package-json/v/Andiweli/ioBroker.connectlife?label=version)
![AI Assisted Coding](https://img.shields.io/badge/AI-Assisted%20Coding-white)
[![Support via PayPal](https://img.shields.io/badge/Support%20via-PayPal-0070BA?logo=paypal\&logoColor=white)](https://paypal.me/andiweli)


[Deutsche Dokumentation](README_DE.md)

> [!NOTE]
> Experimental, unofficial ioBroker adapter for the ConnectLife Cloud. It has been tested with Hisense air conditioners and a Hisense refrigerator. Manufacturer information is available on the [Hisense website](https://global.hisense.com/).
> Accounts created exclusively through Google, Apple or Microsoft sign-in are not currently supported. The adapter requires a ConnectLife email address and password.

## Requirements

- Node.js 22 or 24
- js-controller 6.0.11 or newer
- Admin 7.6.20 or newer
- A ConnectLife account with an email address and ConnectLife password

## Features

- ConnectLife login via Gigya and OAuth
- OAuth refresh-token support to reduce full account logins
- Encrypted storage of the login session, so adapter restarts and updates do not trigger new full account logins
- Rate-limit handling with exponential backoff and a visible next retry time
- Automatic discovery of devices registered in the account
- Periodic retrieval of `statusList`
- Automatic creation of raw property states
- Air-conditioner control for power, target temperature, operating mode, fan speed, silent, turbo, eco, horizontal swing and vertical swing
- Read-only status states for washing machines (e.g. Hisense/Gorenje, device type 025): program, status, remaining time, progress, end time, spin speed, energy and water consumption
- Refrigerator control (device type `026`) for fridge, freezer and variable-zone target temperatures, super cool, super freeze, eco and holiday mode, plus read-only compartment and ambient temperatures, ambient humidity and door/over-temperature alarms below `status`. States are only created for features the appliance reports, and temperature limits are taken from the appliance
- Optional writing of unknown raw properties
- Connection and error states below `info`
- Automatic one-time retry after a ConnectLife `randStr check fail` response
- Automatic one-time fast retry after an initial transient cloud or device-synchronization error
- Cloud connection status separated from individual device-synchronization errors
- Stable connection indicator during isolated temporary cloud errors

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

Open the created instance and enter the ConnectLife email address and password.

## Login rate limits

ConnectLife may temporarily reject full account logins when too many login attempts occur. During this period the instance remains yellow, `info.connection` is `false`, and the adapter writes the reason and scheduled retry time to `info.lastError` and `info.nextRetry`.

Leave the adapter running so its exponential backoff can control the retries. After a successful login, `info.connection` becomes `true` and both retry states are cleared.

The adapter stores its login session (OAuth tokens and an active login backoff) encrypted in `info.session`. After a restart or update it continues with the stored session instead of performing a new full account login, and an active backoff is respected. The session is only reused for the same ConnectLife login; to force a fresh login, delete the value of `info.session` and restart the instance.

## Writing raw properties

The adapter stores the original properties returned by ConnectLife below `devices.<device>.raw`.

When **Allow writes to unknown raw properties** is enabled, these original properties can be sent directly to the ConnectLife Cloud. This is primarily intended for testing functions that do not yet have a dedicated control state. Not every raw property is writable, and invalid values may be rejected by the cloud or device.

Keep this option disabled for normal operation.

## Washing machines

For washing machines (tested with a Gorenje washing machine, device type `025`), the adapter creates the following **read-only** states below `devices.<device>.controls`:

| State | Meaning |
|---|---|
| `running` | Program is running |
| `finished` | Program finished, laundry not yet removed (resets when the door is opened) |
| `statusText` | Readable status in the system language: Standby, Wash, Rinse, Spin, Dry, Finished, Error (with error text) |
| `machineStatus` | Machine status (code) |
| `programId` | Selected program (code) |
| `programPhase` | Current program phase (code) |
| `remainingTime` | Remaining time in minutes |
| `totalTime` | Total program time in minutes |
| `progress` | Program progress in % |
| `endTime` | Estimated end time (HH:MM), empty when not running |
| `temperatureLevel` | Temperature level (code, not °C) |
| `spinSpeed` | Spin speed in rpm |
| `rinseCount` | Number of rinses |
| `doorStatus` | Door status (code) |
| `childLock` | Child lock active |
| `errorCode` | Error code (0 = no error) |
| `energyConsumption` | Energy consumption in kWh |
| `waterConsumption` | Water consumption in litres |

ConnectLife does not document the code values. Known codes are shown as text (in German or English, depending on the system language); unknown codes are shown as numbers:

- `machineStatus`: 0 = finished, 1 = standby, 2 = running, 4 = error
- `programPhase`: 3 = wash, 4 = rinse, 7 = spin, 8 = dry, 10 = finished (only meaningful while a program is running or finished)
- `doorStatus`: 1 = unlocked, 3 = locked
- `errorCode`: 0 = no error, 13 = door open
- `programId`: 1 = cotton drying, 2 = synthetics drying, 4 = refresh, 5 = extra hygiene, 6 = drum clean, 7 = cotton, 8 = synthetics, 9 = Eco 40-60, 10 = wool, 11 = quick wash + dry, 14 = spin, 16 = baby, 20 = rinse + spin, 41 = Power 49', 49 = daily wash
- `temperatureLevel`: wash temperature in steps of 10 °C (e.g. 4 = 40 °C, 6 = 60 °C)

Further programs and temperature levels will be added as they are identified. These states cannot be written; remote control of washing machines is intentionally not supported.

## Object structure

```text
connectlife.0
├── info
│   ├── connection
│   ├── lastUpdate
│   ├── lastError
│   ├── nextRetry
│   └── session
└── devices
    └── DEVICE
        ├── info
        ├── status
        ├── controls
        └── raw
```

## Important notice

The ConnectLife interface used by this adapter is unofficial and reverse-engineered. Endpoints, keys, properties or the login flow may change without notice.

This adapter was developed with AI assistance and is available at https://github.com/Andiweli/ioBroker.connectlife

Based in part on https://github.com/Bilan/connectlife-api-connector

## Not yet included

- Energy consumption
- Publication in the official ioBroker adapter repository

## Changelog

### **WORK IN PROGRESS**

- Fixed ConnectLife logins failing with `403048 Api rate limit exceeded` by no longer sending a hard-coded, shared Gigya `gmid`.
- Added read-only washing machine states below `controls` (program, status, remaining time, progress, end time, spin speed, energy and water consumption).
- Added readable texts for known washing machine codes (machine status, phases, door, errors, 15 programs, temperatures), a `finished` indicator and a `statusText` state.
- Updated dependencies (adapter-core, axios, eslint-config, release-script, @types/node, @iobroker/testing) and the GitHub check action.
- Writes to read-only states are no longer forwarded to the ConnectLife Cloud.
- The login session is stored encrypted in `info.session`, so restarts and updates no longer cause full account logins and login rate limits.
- Added refrigerator support (device type `026`) with friendly control and status states. Air-conditioner states are unchanged.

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
