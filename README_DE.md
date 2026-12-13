<img src="admin/connectlife.svg" width="160" alt="ConnectLife-Cloud-Icon">

# ConnectLife Cloud für ioBroker

[English documentation](README.md)

> [!NOTE]
> Experimenteller, inoffizieller ioBroker-Adapter für die ConnectLife-Cloud. Getestet wurde er mit Hisense-Klimageräten, einem Hisense-Kühlschrank und einem Gorenje-Waschtrockner.
> Konten, die ausschließlich über Google, Apple oder Microsoft angelegt wurden, werden derzeit nicht unterstützt. Der Adapter benötigt eine ConnectLife-E-Mail-Adresse und ein ConnectLife-Passwort.

## Voraussetzungen

- Node.js 22 oder 24
- js-controller 6.0.11 oder neuer
- Admin 7.6.20 oder neuer
- ein ConnectLife-Konto mit E-Mail-Adresse und ConnectLife-Passwort

## Unterstützte Geräte

| Gerät | ConnectLife-Typ | Was der Adapter bietet |
|---|---|---|
| Klimaanlage | z. B. `009` | Steuerung: Ein/Aus, Solltemperatur, Betriebsart, Lüfterstufe, Silent, Turbo, Eco, Luftführung |
| Waschmaschine / Waschtrockner | `025` | Nur-Lese-Status: Programm, Phase, Restlaufzeit, Fortschritt, Endzeit, Temperatur, Schleuderdrehzahl, Strom- und Wasserverbrauch |
| Kühlschrank | `026` | Steuerung: Solltemperaturen, Super-Kühlen, Super-Gefrieren, Eco, Urlaubsmodus. Status: Temperaturen, Luftfeuchtigkeit, Tür- und Übertemperatur-Alarme |
| Andere ConnectLife-Geräte | – | Alle Original-Eigenschaften als Rohdatenpunkte unter `raw` |

## Funktionen

- ConnectLife-Login über Gigya und OAuth mit Refresh-Token
- verschlüsselte Speicherung der Login-Sitzung, damit Neustarts und Updates keine neuen vollständigen Kontoanmeldungen auslösen
- Behandlung von Login-Ratenlimits mit exponentiellem Backoff und sichtbarer Uhrzeit des nächsten Versuchs
- automatische Erkennung aller Geräte im Konto und regelmäßiger Abruf
- verständliche, typisierte Datenpunkte für Klimaanlagen, Waschmaschinen und Kühlschränke
- optionale Rohdatenpunkte für jede Original-Eigenschaft, optional beschreibbar
- Verbindungs- und Fehlerstatus unter `info`
- automatische Wiederholung nach vorübergehenden Cloud-Fehlern und `randStr check fail`

## Installation über ioBroker

Im ioBroker-Admin den Expertenmodus aktivieren und **Adapter aus eigener URL installieren** wählen.

GitHub-Adresse:

```text
https://github.com/Andiweli/ioBroker.connectlife
```

Danach die Instanz öffnen und die ConnectLife-E-Mail-Adresse sowie das Passwort eintragen. Updates werden auf dieselbe Weise installiert.

## Klimaanlagen

Beschreibbare Datenpunkte unter `devices.<Gerät>.controls`:

| Datenpunkt | Bedeutung |
|---|---|
| `power` | Ein/Aus |
| `targetTemperature` | Solltemperatur in °C |
| `mode` | Betriebsart: Lüften, Heizen, Kühlen, Entfeuchten, Automatik |
| `fanSpeed` | Lüfterstufe: Auto, sehr niedrig, niedrig, mittel, hoch, sehr hoch |
| `silent` | Silent-Modus |
| `turbo` | Turbo-Modus |
| `eco` | Eco-Modus |
| `horizontalSwing` | Horizontale Luftführung: gerade, rechts, beide Seiten, schwenken, links |
| `verticalSwing` | Vertikale Luftführung |

## Waschmaschinen und Waschtrockner

Getestet mit einem Gorenje-Waschtrockner (WDG39014, Gerätetyp `025`). Der Adapter legt unter `devices.<Gerät>.controls` folgende **Nur-Lese**-Datenpunkte an:

| Datenpunkt | Bedeutung |
|---|---|
| `running` | Programm läuft |
| `finished` | Programm fertig, Wäsche noch nicht entnommen (wird beim Öffnen der Tür zurückgesetzt) |
| `statusText` | Lesbarer Status in der Systemsprache: Standby, Waschen, Spülen, Schleudern, Trocknen, Fertig, Fehler (mit Fehlertext) |
| `machineStatus` | Gerätestatus |
| `programId` | Gewähltes Programm |
| `programPhase` | Aktuelle Programmphase |
| `remainingTime` | Restlaufzeit in Minuten |
| `totalTime` | Gesamtdauer des Programms in Minuten |
| `progress` | Programmfortschritt in % |
| `endTime` | Voraussichtliches Ende (HH:MM), leer wenn kein Programm läuft |
| `temperatureLevel` | Waschtemperatur-Stufe (z. B. 4 = 40 °C) |
| `spinSpeed` | Schleuderdrehzahl in U/min |
| `rinseCount` | Anzahl der Spülgänge |
| `doorStatus` | Türverriegelung |
| `childLock` | Kindersicherung aktiv |
| `errorCode` | Fehlercode |
| `energyConsumption` | Stromverbrauch des aktuellen Waschgangs in kWh |
| `waterConsumption` | Wasserverbrauch des aktuellen Waschgangs in Litern |

ConnectLife dokumentiert die Code-Werte nicht. Bekannte Codes werden als Text angezeigt (je nach Systemsprache auf Deutsch oder Englisch), unbekannte weiterhin als Zahl:

- `machineStatus`: 0 = Fertig, 1 = Standby, 2 = In Betrieb, 4 = Fehler
- `programPhase`: 3 = Waschen, 4 = Spülen, 7 = Schleudern, 8 = Trocknen, 10 = Fertig (nur aussagekräftig, solange ein Programm läuft oder fertig ist)
- `doorStatus`: 1 = Entriegelt, 3 = Verriegelt
- `errorCode`: 0 = Kein Fehler, 13 = Tür offen
- `programId`: 1 = Baumwolle Trocknen, 2 = Synthetik Trocknen, 4 = Auffrischen, 5 = Extra Hygiene, 6 = Trommelreinigung, 7 = Baumwolle, 8 = Synthetik, 9 = Eco 40-60, 10 = Wolle, 11 = Schnell Waschen + Trocknen, 14 = Schleudern, 16 = Baby, 20 = Spülen + Schleudern, 41 = Power 49', 49 = Tägliche Wäsche
- `temperatureLevel`: Waschtemperatur in 10-°C-Schritten (z. B. 4 = 40 °C, 6 = 60 °C)

Weitere Programme werden ergänzt, sobald sie bekannt sind. Diese Datenpunkte sind nicht beschreibbar; eine Fernsteuerung der Waschmaschine ist bewusst nicht vorgesehen.

## Kühlschränke

Getestet mit einem Hisense BCD-560WP2BWF1 (Gerätetyp `026`). Datenpunkte werden nur für Funktionen angelegt, die das Gerät meldet; die Temperaturgrenzen kommen vom Gerät.

Beschreibbare Datenpunkte unter `devices.<Gerät>.controls`:

| Datenpunkt | Bedeutung |
|---|---|
| `fridgeTargetTemperature` | Solltemperatur Kühlteil in °C |
| `freezerTargetTemperature` | Solltemperatur Gefrierteil in °C |
| `variableZoneTargetTemperature` | Solltemperatur variable Zone in °C |
| `superCool` | Super-Kühlen |
| `superFreeze` | Super-Gefrieren |
| `eco` | Eco-Modus |
| `holiday` | Urlaubsmodus |

Nur-Lese-Datenpunkte unter `devices.<Gerät>.status`:

| Datenpunkt | Bedeutung |
|---|---|
| `fridgeTemperature`, `freezerTemperature`, `variableZoneTemperature` | Aktuelle Temperaturen der Fächer in °C |
| `ambientTemperature`, `ambientHumidity` | Umgebungstemperatur in °C und Luftfeuchtigkeit in % |
| `fridgeDoorAlarm`, `freezerDoorAlarm`, `variableZoneDoorAlarm` | Alarm „Tür offen“ |
| `fridgeOverTemperatureAlarm`, `freezerOverTemperatureAlarm`, `variableZoneOverTemperatureAlarm` | Übertemperatur-Alarme |

## Login-Ratenlimits

ConnectLife kann vollständige Kontoanmeldungen vorübergehend ablehnen, wenn in kurzer Zeit zu viele Loginversuche stattfinden. Während dieser Zeit bleibt die Instanz gelb, `info.connection` steht auf `false`, und der Adapter schreibt den Grund sowie die Uhrzeit des nächsten Versuchs nach `info.lastError` und `info.nextRetry`.

Den Adapter in diesem Zustand weiterlaufen lassen, damit der exponentielle Backoff die Wiederholungen kontrolliert. Nach einem erfolgreichen Login wird `info.connection` auf `true` gesetzt und beide Retry-Datenpunkte werden geleert.

Der Adapter speichert seine Login-Sitzung (OAuth-Tokens und einen aktiven Login-Backoff) verschlüsselt in `info.session`. Nach einem Neustart oder Update arbeitet er mit der gespeicherten Sitzung weiter, statt sich erneut vollständig anzumelden, und hält einen laufenden Backoff ein. Die Sitzung wird nur für dasselbe ConnectLife-Konto wiederverwendet. Für eine erzwungene Neuanmeldung den Wert von `info.session` löschen und die Instanz neu starten.

## Rohdatenpunkte

Ist **Rohdatenpunkte anlegen** aktiviert, legt der Adapter alle von ConnectLife gelieferten Original-Eigenschaften unter `devices.<Gerät>.raw` ab.

Ist **Schreiben auf unbekannte Rohdatenpunkte erlauben (erweitert)** aktiviert, können solche Original-Eigenschaften direkt an die ConnectLife-Cloud gesendet werden. Das ist hauptsächlich zum Testen noch nicht abgebildeter Funktionen gedacht. Nicht jeder Rohdatenpunkt ist tatsächlich beschreibbar; ungültige Werte können von der Cloud oder vom Gerät abgelehnt werden. Für den normalen Betrieb sollte diese Option ausgeschaltet bleiben.

## Objektstruktur

```text
connectlife.0
├── info
│   ├── connection      Cloud-Verbindung
│   ├── lastUpdate      letzte erfolgreiche Aktualisierung
│   ├── lastError       letzte Fehlermeldung
│   ├── nextRetry       nächster Loginversuch während einer Sperre
│   └── session         verschlüsselte Login-Sitzung
└── devices
    └── GERÄT
        ├── info        Name, Raum, Typ, Online
        ├── status      Nur-Lese-Werte und komplettes Status-JSON
        ├── controls    verständliche Datenpunkte (beschreibbar, sofern nicht als Nur-Lese markiert)
        └── raw         Original-Eigenschaften von ConnectLife (optional)
```

## Wichtiger Hinweis

Die verwendete ConnectLife-Schnittstelle ist nicht offiziell dokumentiert. Sie wurde aus der ConnectLife-App rekonstruiert. Endpunkte, Schlüssel, Eigenschaften oder der Login können sich jederzeit ändern.

Dieser Adapter wurde KI-unterstützt entwickelt und ist erhältlich unter https://github.com/Andiweli/ioBroker.connectlife

Basiert auf Teilen von https://github.com/Bilan/connectlife-api-connector. Danke an [@AlanSRU](https://github.com/AlanSRU) für die Kühlschrank-Unterstützung und die Login-Korrektur.

## Noch nicht enthalten

- Energiestatistiken und Verbrauchsverlauf
- Veröffentlichung im offiziellen ioBroker-Adapter-Repository

## Changelog

### 0.4.0 (2026-12-13)

- Unterstützung für Waschmaschinen und Waschtrockner (Gerätetyp `025`): Nur-Lese-Datenpunkte für Programm, Phase, Statustext, Restlaufzeit, Fortschritt, Endzeit, Temperatur, Schleuderdrehzahl, Kindersicherung, Fehlercode sowie Strom- und Wasserverbrauch, mit lesbaren Texten für bekannte Codes.
- Kühlschrank-Unterstützung (Gerätetyp `026`) mit Solltemperaturen, Super-Kühlen, Super-Gefrieren, Eco- und Urlaubsmodus sowie Fachtemperaturen und Alarmen (von @AlanSRU).
- Behoben: ConnectLife-Anmeldungen scheiterten mit `403048 Api rate limit exceeded`, weil eine fest codierte, von allen Installationen geteilte Gigya-`gmid` gesendet wurde (von @AlanSRU).
- Die Login-Sitzung wird verschlüsselt in `info.session` gespeichert; Neustarts und Updates führen dadurch nicht mehr zu vollständigen Kontoanmeldungen und Login-Sperren.
- Schreibversuche auf Nur-Lese-Datenpunkte werden nicht mehr an die ConnectLife-Cloud weitergeleitet.
- Abhängigkeiten und Testwerkzeuge aktualisiert.

### 0.3.1 (2026-08-06)

- Alle gemeldeten ESLint-/Prettier-Formatierungsfehler behoben, damit Paket- und Integrationstests ausgeführt werden können.
- Prüf- und Deploy-Jobs auf Node.js 24 ausgerichtet; Node.js 22 bleibt als Laufzeit und Testversion unterstützt.
- Metadaten in `io-package.json` an das aktuelle Schema angepasst und Axios aktualisiert.
- Startverhalten nach Adapter-Updates verbessert: Die Cloud-Verbindung wird unmittelbar nach einem erfolgreichen Abruf der Geräteliste als aktiv markiert.
- Fehler einzelner Gerätesynchronisierungen vom Cloud-Verbindungsstatus getrennt und eine einmalige schnelle automatische Erstwiederholung ergänzt.
- Eindeutige Startprotokolle und eine übergeordnete Fehlerbehandlung für die Initialisierung ergänzt.
- Laufzeitvoraussetzungen und das Verhalten bei ConnectLife-Login-Ratenlimits dokumentiert.

### 0.3.0 (2026-08-05)

- Mindestversion auf Node.js 22 angehoben und ioBroker-/Release-Abhängigkeiten aktualisiert.
- CI in aufeinanderfolgende Prüf-, Adaptertest- und tagbasierte Release-Jobs überführt.
- Ratenlimit-Planung direkt in den Adapter integriert und den temporären Wrapper entfernt.
- Normale Node.js-Timer durch vom Adapter verwaltete Timer ersetzt.
- Responsives JSONConfig und vollständige Admin-Übersetzungen ergänzt.
- Wartungsdateien und Einstellungen für den Repository-Checker ergänzt.

### 0.2.3 (2026-08-04)

- Ratenlimit-Wiederholungen ohne blockierenden Adapterstart geplant.
- `info.nextRetry` ergänzt.

### 0.2.1 (2026-08-04)

- OAuth-Refresh-Token und exponentiellen Login-Backoff ergänzt.

### 0.2.0 (2026-08-04)

- Adapterstruktur, geschützte Zugangsdaten, JSONConfig-i18n und Standardtests modernisiert.

## Lizenz

MIT-Lizenz

Copyright (c) 2026 Andreas Stürmer