<img src="admin/connectlife.svg" width="160" alt="ConnectLife-Cloud-Icon">

# ConnectLife Cloud für ioBroker

[English documentation](README.md)

> [!NOTE]
> Experimenteller, inoffizieller ioBroker-Adapter für die ConnectLife-Cloud. Getestet wurde er mit Hisense-Klimageräten und einem Hisense-Kühlschrank.
> Konten, die ausschließlich über Google, Apple oder Microsoft angelegt wurden, werden derzeit nicht unterstützt. Der Adapter benötigt eine ConnectLife-E-Mail-Adresse und ein ConnectLife-Passwort.

## Voraussetzungen

- Node.js 22 oder 24
- js-controller 6.0.11 oder neuer
- Admin 7.6.20 oder neuer
- ein ConnectLife-Konto mit E-Mail-Adresse und ConnectLife-Passwort

## Funktionen

- ConnectLife-Login über Gigya und OAuth
- OAuth-Refresh-Token zur Reduktion vollständiger Kontoanmeldungen
- verschlüsselte Speicherung der Login-Sitzung, damit Neustarts und Updates keine neuen vollständigen Kontoanmeldungen auslösen
- Behandlung von Login-Ratenlimits mit exponentiellem Backoff und sichtbarer Uhrzeit des nächsten Versuchs
- automatische Erkennung der im Konto vorhandenen Geräte
- regelmäßiger Abruf von `statusList`
- automatische Anlage von Rohdatenpunkten
- Klimaanlagen-Steuerung für Ein/Aus, Solltemperatur, Betriebsart, Lüfterstufe, Silent, Turbo, Eco sowie horizontale und vertikale Luftführung
- Nur-Lese-Statusdatenpunkte für Waschmaschinen (z. B. Hisense/Gorenje, Gerätetyp 025): Programm, Status, Restlaufzeit, Fortschritt, Endzeit, Schleuderdrehzahl, Strom- und Wasserverbrauch
- Kühlschrank-Steuerung (Gerätetyp `026`) für die Solltemperaturen von Kühlteil, Gefrierteil und variabler Zone, Super-Kühlen, Super-Gefrieren, Eco und Urlaubsmodus sowie schreibgeschützte Fach- und Umgebungstemperaturen, Umgebungsfeuchte und Tür-/Übertemperaturalarme unter `status`. Datenpunkte werden nur für Funktionen angelegt, die das Gerät meldet; die Temperaturgrenzen stammen vom Gerät
- optionales Schreiben unbekannter Roh-Properties
- Verbindungs- und Fehlerstatus unter `info`
- automatische einmalige Wiederholung bei einem ConnectLife-Fehler `randStr check fail`
- automatische einmalige schnelle Wiederholung nach einem vorübergehenden Fehler beim ersten Cloud-Abruf oder bei der Gerätesynchronisierung
- getrennte Bewertung von Cloud-Verbindung und Fehlern einzelner Gerätesynchronisierungen
- stabilere Verbindungsanzeige bei einzelnen vorübergehenden Cloud-Fehlern

## Installation über ioBroker

Im ioBroker-Admin den Expertenmodus aktivieren und **Adapter aus eigener URL installieren** wählen.

GitHub-Adresse:

```text
https://github.com/Andiweli/ioBroker.connectlife
```

Danach die Instanz öffnen und die ConnectLife-E-Mail-Adresse sowie das Passwort eintragen.

## Login-Ratenlimits

ConnectLife kann vollständige Kontoanmeldungen vorübergehend ablehnen, wenn in kurzer Zeit zu viele Loginversuche stattfinden. Während dieser Zeit bleibt die Instanz gelb, `info.connection` steht auf `false`, und der Adapter schreibt den Grund sowie die Uhrzeit des nächsten Versuchs nach `info.lastError` und `info.nextRetry`.

Den Adapter in diesem Zustand weiterlaufen lassen, damit der exponentielle Backoff die Wiederholungen kontrolliert. Nach einem erfolgreichen Login wird `info.connection` auf `true` gesetzt und beide Retry-Datenpunkte werden geleert.

Der Adapter speichert seine Login-Sitzung (OAuth-Tokens und einen aktiven Login-Backoff) verschlüsselt in `info.session`. Nach einem Neustart oder Update arbeitet er mit der gespeicherten Sitzung weiter, statt sich erneut vollständig anzumelden, und hält einen laufenden Backoff ein. Die Sitzung wird nur für dasselbe ConnectLife-Konto wiederverwendet. Für eine erzwungene Neuanmeldung den Wert von `info.session` löschen und die Instanz neu starten.

## Schreiben auf Rohdatenpunkte

Unter `devices.<Gerät>.raw` legt der Adapter die von ConnectLife gelieferten Original-Eigenschaften ab.

Ist **Schreiben auf unbekannte Rohdatenpunkte erlauben** aktiviert, können solche Original-Eigenschaften direkt an die ConnectLife-Cloud gesendet werden. Das ist hauptsächlich zum Testen noch nicht komfortabel abgebildeter Funktionen gedacht. Nicht jeder Rohdatenpunkt ist tatsächlich beschreibbar; ungültige Werte können von der Cloud oder vom Gerät abgelehnt werden.

Für den normalen Betrieb sollte diese Option ausgeschaltet bleiben.

## Waschmaschinen

Für Waschmaschinen (getestet mit einer Gorenje-Waschmaschine, Gerätetyp `025`) legt der Adapter unter `devices.<Gerät>.controls` folgende **Nur-Lese**-Datenpunkte an:

| Datenpunkt | Bedeutung |
|---|---|
| `running` | Programm läuft |
| `finished` | Programm fertig, Wäsche noch nicht entnommen (wird beim Öffnen der Tür zurückgesetzt) |
| `statusText` | Lesbarer Status in der Systemsprache: Standby, Waschen, Spülen, Schleudern, Trocknen, Fertig, Fehler (mit Fehlertext) |
| `machineStatus` | Gerätestatus (Code) |
| `programId` | Gewähltes Programm (Code) |
| `programPhase` | Aktuelle Programmphase (Code) |
| `remainingTime` | Restlaufzeit in Minuten |
| `totalTime` | Gesamtdauer des Programms in Minuten |
| `progress` | Programmfortschritt in % |
| `endTime` | Voraussichtliches Ende (HH:MM), leer wenn kein Programm läuft |
| `temperatureLevel` | Temperaturstufe (Code, nicht °C) |
| `spinSpeed` | Schleuderdrehzahl in U/min |
| `rinseCount` | Anzahl der Spülgänge |
| `doorStatus` | Türstatus (Code) |
| `childLock` | Kindersicherung aktiv |
| `errorCode` | Fehlercode (0 = kein Fehler) |
| `energyConsumption` | Stromverbrauch in kWh |
| `waterConsumption` | Wasserverbrauch in Litern |

ConnectLife dokumentiert die Code-Werte nicht. Bekannte Codes werden als Text angezeigt (je nach Systemsprache auf Deutsch oder Englisch), unbekannte weiterhin als Zahl:

- `machineStatus`: 0 = Fertig, 1 = Standby, 2 = In Betrieb, 4 = Fehler
- `programPhase`: 3 = Waschen, 4 = Spülen, 7 = Schleudern, 8 = Trocknen, 10 = Fertig (nur aussagekräftig, solange ein Programm läuft oder fertig ist)
- `doorStatus`: 1 = Entriegelt, 3 = Verriegelt
- `errorCode`: 0 = Kein Fehler, 13 = Tür offen
- `programId`: 1 = Baumwolle Trocknen, 2 = Synthetik Trocknen, 4 = Auffrischen, 5 = Extra Hygiene, 6 = Trommelreinigung, 7 = Baumwolle, 8 = Synthetik, 9 = Eco 40-60, 10 = Wolle, 11 = Schnell Waschen + Trocknen, 14 = Schleudern, 16 = Baby, 20 = Spülen + Schleudern, 41 = Power 49', 49 = Tägliche Wäsche
- `temperatureLevel`: Waschtemperatur in 10-°C-Schritten (z. B. 4 = 40 °C, 6 = 60 °C)

Weitere Programme und Temperaturstufen werden ergänzt, sobald sie bekannt sind. Diese Datenpunkte sind nicht beschreibbar; eine Fernsteuerung der Waschmaschine ist bewusst nicht vorgesehen.

## Erwartete Objektstruktur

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

## Wichtiger Hinweis

Die verwendete ConnectLife-Schnittstelle ist nicht offiziell dokumentiert. Sie wurde aus der ConnectLife-App rekonstruiert. Endpunkte, Schlüssel, Eigenschaften oder der Login können sich jederzeit ändern.

Dieser Adapter wurde KI-unterstützt entwickelt und ist erhältlich unter https://github.com/Andiweli/ioBroker.connectlife

Basiert auf Teilen von https://github.com/Bilan/connectlife-api-connector

## Noch nicht enthalten

- Energieverbrauch
- Veröffentlichung im offiziellen ioBroker-Adapter-Repository

## Changelog

### **WORK IN PROGRESS**

- Behoben: ConnectLife-Anmeldungen scheiterten mit `403048 Api rate limit exceeded`, weil eine fest codierte, von allen Installationen geteilte Gigya-`gmid` gesendet wurde. Diese wird nicht mehr gesendet.
- Nur-Lese-Datenpunkte für Waschmaschinen unter `controls` ergänzt (Programm, Status, Restlaufzeit, Fortschritt, Endzeit, Schleuderdrehzahl, Strom- und Wasserverbrauch).
- Lesbare Texte für bekannte Waschmaschinen-Codes (Gerätestatus, Phasen, Tür, Fehler, 15 Programme, Temperaturen) sowie die Datenpunkte `finished` und `statusText` ergänzt.
- Abhängigkeiten (adapter-core, axios, eslint-config, release-script, @types/node, @iobroker/testing) und die GitHub-Prüfaktion aktualisiert.
- Schreibversuche auf Nur-Lese-Datenpunkte werden nicht mehr an die ConnectLife-Cloud weitergeleitet.
- Die Login-Sitzung wird verschlüsselt in `info.session` gespeichert; Neustarts und Updates führen dadurch nicht mehr zu vollständigen Kontoanmeldungen und Login-Sperren.
- Kühlschrank-Unterstützung (Gerätetyp `026`) mit eigenen Steuer- und Status-Datenpunkten hinzugefügt. Die Klimaanlagen-Datenpunkte bleiben unverändert.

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