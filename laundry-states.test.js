const assert = require("node:assert/strict");
const { buildLaundryStates, isLaundryStatus } = require("./lib/laundry-states");

// Excerpt of a real Gorenje washing machine (device type 025) while running.
const runningWasher = {
    machine_status: "2",
    Selected_program_ID: "8",
    Current_program_phase: "3",
    Selected_program_remaining_time_in_minutes: "74",
    Selected_program_total_time_in_minutes: "162",
    temperature: "6",
    Spin_speed_rpm: "14",
    RinseNum: "3",
    Door_status: "3",
    Child_lock: "0",
    error_code: "0",
    Electricit_consumption_int: "0",
    Electricit_consumption_decimal: "87",
    Water_consumption_int: "9",
    Water_consumption_decimal: "81",
    " slotdry": "0",
};

function toMap(states) {
    return Object.fromEntries(states.map(state => [state.id, state]));
}

describe("Laundry states", () => {
    it("detects laundry appliances and ignores air conditioners", () => {
        assert.equal(isLaundryStatus(runningWasher), true);
        assert.equal(isLaundryStatus({ t_power: "1", t_temp: "22" }), false);
        assert.deepEqual(buildLaundryStates({ t_power: "1", t_temp: "22" }), []);
    });

    it("converts a running washing machine into typed values", () => {
        const now = new Date(2026, 11, 12, 18, 0, 0);
        const states = toMap(buildLaundryStates(runningWasher, now));

        assert.equal(states.running.value, true);
        assert.equal(states.machineStatus.value, 2);
        assert.equal(states.programId.value, 8);
        assert.equal(states.programPhase.value, 3);
        assert.equal(states.remainingTime.value, 74);
        assert.equal(states.remainingTime.unit, "min");
        assert.equal(states.totalTime.value, 162);
        assert.equal(states.progress.value, 54);
        assert.equal(states.endTime.value, "19:14");
        assert.equal(states.temperatureLevel.value, 6);
        assert.equal(states.spinSpeed.value, 1400);
        assert.equal(states.rinseCount.value, 3);
        assert.equal(states.doorStatus.value, 3);
        assert.equal(states.childLock.value, false);
        assert.equal(states.errorCode.value, 0);
        assert.equal(states.energyConsumption.value, 0.87);
        assert.equal(states.waterConsumption.value, 9.81);
    });

    it("reports no progress and no end time while idle", () => {
        const idle = {
            ...runningWasher,
            machine_status: "0",
            Selected_program_remaining_time_in_minutes: "162",
        };
        const states = toMap(buildLaundryStates(idle));

        assert.equal(states.running.value, false);
        assert.equal(states.progress.value, 0);
        assert.equal(states.endTime.value, "");
    });

    it("skips values the appliance does not report", () => {
        const minimal = {
            machine_status: "0",
            Selected_program_remaining_time_in_minutes: "0",
        };
        const states = toMap(buildLaundryStates(minimal));

        assert.equal(states.spinSpeed, undefined);
        assert.equal(states.energyConsumption, undefined);
        assert.equal(states.childLock, undefined);
        assert.equal(states.progress, undefined);
    });

    it("shows readable texts for known codes in the system language", () => {
        const de = toMap(buildLaundryStates(runningWasher, new Date(), "de"));
        assert.equal(de.statusText.value, "Waschen");
        assert.equal(de.programId.states[8], "Synthetik");
        assert.equal(de.temperatureLevel.states[6], "60 °C");
        assert.equal(de.doorStatus.states[3], "Verriegelt");
        assert.equal(de.machineStatus.states[2], "In Betrieb");

        const en = toMap(buildLaundryStates({ ...runningWasher, Current_program_phase: "7" }));
        assert.equal(en.statusText.value, "Spin");
        assert.equal(en.programPhase.states[4], "Rinse");

        const drying = toMap(
            buildLaundryStates(
                { ...runningWasher, Selected_program_ID: "2", Current_program_phase: "8", temperature: "0" },
                new Date(),
                "de",
            ),
        );
        assert.equal(drying.statusText.value, "Trocknen");
        assert.equal(drying.programId.states[2], "Synthetik Trocknen");
    });

    it("reports a finished program until the door is opened", () => {
        const finished = {
            ...runningWasher,
            machine_status: "0",
            Current_program_phase: "10",
            Door_status: "1",
            Selected_program_remaining_time_in_minutes: "0",
        };
        const atEnd = toMap(buildLaundryStates(finished, new Date(), "de"));
        assert.equal(atEnd.running.value, false);
        assert.equal(atEnd.finished.value, true);
        assert.equal(atEnd.statusText.value, "Fertig");
        assert.equal(atEnd.progress.value, 100);
        assert.equal(atEnd.endTime.value, "");

        const stillReportedRunning = toMap(buildLaundryStates({ ...finished, machine_status: "2" }, new Date(), "de"));
        assert.equal(stillReportedRunning.running.value, false);
        assert.equal(stillReportedRunning.finished.value, true);

        const doorOpened = toMap(buildLaundryStates({ ...finished, Current_program_phase: "3" }, new Date(), "de"));
        assert.equal(doorOpened.finished.value, false);
        assert.equal(doorOpened.statusText.value, "Fertig");
        assert.equal(doorOpened.progress.value, 0);
    });

    it("shows standby, errors, temperatures and further programs", () => {
        const standby = toMap(buildLaundryStates({ ...runningWasher, machine_status: "1" }, new Date(), "de"));
        assert.equal(standby.statusText.value, "Standby");
        assert.equal(standby.running.value, false);

        const doorError = toMap(
            buildLaundryStates({ ...runningWasher, machine_status: "4", error_code: "13" }, new Date(), "de"),
        );
        assert.equal(doorError.statusText.value, "Fehler: Tür offen");
        assert.equal(doorError.errorCode.states[13], "Tür offen");
        assert.equal(doorError.machineStatus.states[4], "Fehler");

        const unknownError = toMap(buildLaundryStates({ ...runningWasher, machine_status: "4", error_code: "99" }));
        assert.equal(unknownError.statusText.value, "Error: 99");

        const cotton = toMap(
            buildLaundryStates({ ...runningWasher, Selected_program_ID: "7", temperature: "4" }, new Date(), "de"),
        );
        assert.equal(cotton.programId.states[7], "Baumwolle");
        assert.equal(cotton.programId.states[49], "Tägliche Wäsche");
        assert.equal(cotton.temperatureLevel.states[4], "40 °C");
        assert.equal(cotton.temperatureLevel.states[9], "90 °C");
        assert.equal(cotton.temperatureLevel.states[0], undefined);
    });
});
