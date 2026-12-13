"use strict";

/**
 * Friendly, read-only states for ConnectLife laundry appliances
 * (e.g. Hisense/Gorenje washing machines with device type code 025).
 *
 * The ConnectLife cloud reports every value as a string. This module converts the
 * most important properties into typed values. Codes whose meaning is not yet
 * confirmed (program, phase, door, temperature level) are exposed as plain numbers.
 */

const RUNNING_MACHINE_STATUS = 2;
const FINISHED_PROGRAM_PHASE = 10;
const ERROR_MACHINE_STATUS = 4;

// The temperature level is the wash temperature in steps of 10 °C (e.g. 4 = 40 °C, 6 = 60 °C).
const TEMPERATURE_TEXTS = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(level => [level, `${level * 10} °C`]));

/**
 * Known code values, confirmed on a Gorenje washer-dryer (WDG39014, device type 025).
 * Unknown codes are still shown as plain numbers.
 */
const TEXTS = {
    de: {
        machineStatus: { 0: "Fertig", 1: "Standby", 2: "In Betrieb", 4: "Fehler" },
        programPhase: { 3: "Waschen", 4: "Spülen", 7: "Schleudern", 8: "Trocknen", 10: "Fertig" },
        doorStatus: { 1: "Entriegelt", 3: "Verriegelt" },
        errorCode: { 0: "Kein Fehler", 13: "Tür offen" },
        program: {
            1: "Baumwolle Trocknen",
            2: "Synthetik Trocknen",
            4: "Auffrischen",
            5: "Extra Hygiene",
            6: "Trommelreinigung",
            7: "Baumwolle",
            8: "Synthetik",
            9: "Eco 40-60",
            10: "Wolle",
            11: "Schnell Waschen + Trocknen",
            14: "Schleudern",
            16: "Baby",
            20: "Spülen + Schleudern",
            41: "Power 49'",
            49: "Tägliche Wäsche",
        },
        temperature: TEMPERATURE_TEXTS,
        running: "Läuft",
        ready: "Bereit",
        error: "Fehler",
    },
    en: {
        machineStatus: { 0: "Finished", 1: "Standby", 2: "Running", 4: "Error" },
        programPhase: { 3: "Wash", 4: "Rinse", 7: "Spin", 8: "Dry", 10: "Finished" },
        doorStatus: { 1: "Unlocked", 3: "Locked" },
        errorCode: { 0: "No error", 13: "Door open" },
        program: {
            1: "Cotton drying",
            2: "Synthetics drying",
            4: "Refresh",
            5: "Extra hygiene",
            6: "Drum clean",
            7: "Cotton",
            8: "Synthetics",
            9: "Eco 40-60",
            10: "Wool",
            11: "Quick wash + dry",
            14: "Spin",
            16: "Baby",
            20: "Rinse + spin",
            41: "Power 49'",
            49: "Daily wash",
        },
        temperature: TEMPERATURE_TEXTS,
        running: "Running",
        ready: "Ready",
        error: "Error",
    },
};

/**
 * Returns true if the status list looks like a laundry appliance.
 *
 * @param {Record<string, unknown>} status ConnectLife statusList
 * @returns {boolean}
 */
function isLaundryStatus(status) {
    return (
        Boolean(status) &&
        typeof status === "object" &&
        "machine_status" in status &&
        "Selected_program_remaining_time_in_minutes" in status
    );
}

function toNumber(value) {
    if (value === null || value === undefined || value === "") {
        return null;
    }
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

function has(status, key) {
    return toNumber(status[key]) !== null;
}

function combineIntDecimal(status, intKey, decimalKey) {
    if (!has(status, intKey) && !has(status, decimalKey)) {
        return null;
    }
    const integer = toNumber(status[intKey]) || 0;
    const decimal = toNumber(status[decimalKey]) || 0;
    return Math.round((integer + decimal / 100) * 100) / 100;
}

function formatClock(date) {
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${hours}:${minutes}`;
}

/**
 * Builds the friendly laundry states from a ConnectLife statusList.
 *
 * @param {Record<string, unknown>} status ConnectLife statusList
 * @param {Date} [now] current time, used for the estimated end time
 * @param {string} [language] system language for texts ("de" or "en")
 * @returns {Array<{id: string, name: object, type: string, role: string, unit?: string, states?: object, value: unknown}>}
 */
function buildLaundryStates(status, now = new Date(), language = "en") {
    if (!isLaundryStatus(status)) {
        return [];
    }

    const result = [];
    const texts = TEXTS[language] || TEXTS.en;
    const add = (id, name, type, role, value, unit, states) => {
        if (value === null || value === undefined) {
            return;
        }
        result.push({ id, name, type, role, value, ...(unit ? { unit } : {}), ...(states ? { states } : {}) });
    };

    const machineStatus = toNumber(status.machine_status);
    const remaining = toNumber(status.Selected_program_remaining_time_in_minutes);
    const total = toNumber(status.Selected_program_total_time_in_minutes);
    const phase = toNumber(status.Current_program_phase);
    const finished = phase === FINISHED_PROGRAM_PHASE;
    const running = machineStatus === RUNNING_MACHINE_STATUS && !finished;

    const errorCode = toNumber(status.error_code);
    let statusText = texts.machineStatus[machineStatus] || texts.ready;
    if (machineStatus === ERROR_MACHINE_STATUS) {
        const errorText = errorCode ? texts.errorCode[errorCode] || `${errorCode}` : "";
        statusText = errorText ? `${texts.error}: ${errorText}` : texts.error;
    } else if (running) {
        statusText = texts.programPhase[phase] || texts.running;
    } else if (finished) {
        statusText = texts.programPhase[FINISHED_PROGRAM_PHASE];
    }

    add("running", { en: "Program running", de: "Programm läuft" }, "boolean", "indicator.working", running);
    add(
        "finished",
        { en: "Program finished, laundry not yet removed", de: "Programm fertig, Wäsche noch nicht entnommen" },
        "boolean",
        "indicator",
        finished,
    );
    add("statusText", { en: "Status", de: "Status" }, "string", "text", statusText);
    add(
        "machineStatus",
        { en: "Machine status (code)", de: "Gerätestatus (Code)" },
        "number",
        "value",
        machineStatus,
        undefined,
        texts.machineStatus,
    );
    add(
        "programId",
        { en: "Selected program (code)", de: "Gewähltes Programm (Code)" },
        "number",
        "value",
        toNumber(status.Selected_program_ID),
        undefined,
        texts.program,
    );
    add(
        "programPhase",
        { en: "Program phase (code)", de: "Programmphase (Code)" },
        "number",
        "value",
        phase,
        undefined,
        texts.programPhase,
    );
    add("remainingTime", { en: "Remaining time", de: "Restlaufzeit" }, "number", "value", remaining, "min");
    add("totalTime", { en: "Total program time", de: "Gesamtdauer Programm" }, "number", "value", total, "min");

    if (total !== null && remaining !== null) {
        let progress = total > 0 && running ? Math.round(((total - remaining) / total) * 100) : 0;
        if (finished) {
            progress = 100;
        }
        add(
            "progress",
            { en: "Program progress", de: "Programmfortschritt" },
            "number",
            "value",
            Math.min(100, Math.max(0, progress)),
            "%",
        );
    }

    if (remaining !== null) {
        const endTime = running ? formatClock(new Date(now.getTime() + remaining * 60000)) : "";
        add("endTime", { en: "Estimated end time", de: "Voraussichtliches Ende" }, "string", "text", endTime);
    }

    add(
        "temperatureLevel",
        { en: "Temperature level (code)", de: "Temperaturstufe (Code)" },
        "number",
        "value",
        toNumber(status.temperature),
        undefined,
        texts.temperature,
    );

    if (has(status, "Spin_speed_rpm")) {
        add(
            "spinSpeed",
            { en: "Spin speed", de: "Schleuderdrehzahl" },
            "number",
            "value",
            toNumber(status.Spin_speed_rpm) * 100,
            "rpm",
        );
    }

    add("rinseCount", { en: "Number of rinses", de: "Anzahl Spülgänge" }, "number", "value", toNumber(status.RinseNum));
    add(
        "doorStatus",
        { en: "Door status (code)", de: "Türstatus (Code)" },
        "number",
        "value",
        toNumber(status.Door_status),
        undefined,
        texts.doorStatus,
    );

    if (has(status, "Child_lock")) {
        add(
            "childLock",
            { en: "Child lock", de: "Kindersicherung" },
            "boolean",
            "indicator",
            toNumber(status.Child_lock) !== 0,
        );
    }

    add("errorCode", { en: "Error code", de: "Fehlercode" }, "number", "value", errorCode, undefined, texts.errorCode);
    add(
        "energyConsumption",
        { en: "Energy consumption", de: "Stromverbrauch" },
        "number",
        "value.power.consumption",
        combineIntDecimal(status, "Electricit_consumption_int", "Electricit_consumption_decimal"),
        "kWh",
    );
    add(
        "waterConsumption",
        { en: "Water consumption", de: "Wasserverbrauch" },
        "number",
        "value",
        combineIntDecimal(status, "Water_consumption_int", "Water_consumption_decimal"),
        "l",
    );

    return result;
}

module.exports = { buildLaundryStates, isLaundryStatus };
