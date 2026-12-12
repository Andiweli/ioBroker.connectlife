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
});
