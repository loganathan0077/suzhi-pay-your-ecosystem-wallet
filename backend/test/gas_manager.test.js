const test = require("node:test");
const assert = require("node:assert/strict");

const gasManager = require("../src/treasury/gas.manager");

test("checkGasBalance retrieves gRPC SUI balance and updates state", async () => {
  await gasManager.checkGasBalance({
    getBalance: async () => ({ balance: { balance: "5000000000" } }),
  });
  assert.equal(gasManager.state.gasMonitorStatus, "ok");
  assert.equal(gasManager.state.currentGasBalance, 5000000000);
});

test("checkGasBalance treats zero SUI balance as valid", async () => {
  await gasManager.checkGasBalance({
    getBalance: async () => ({ balance: { balance: "0" } }),
  });
  assert.equal(gasManager.state.gasMonitorStatus, "ok");
  assert.equal(gasManager.state.currentGasBalance, 0);
  assert.equal(gasManager.state.isGasSponsorshipActive, false);
});

test("checkGasBalance marks gasMonitorStatus unavailable on RPC failure", async () => {
  await gasManager.checkGasBalance({
    getBalance: async () => {
      throw new Error("gRPC UNAVAILABLE");
    },
  });
  assert.equal(gasManager.state.gasMonitorStatus, "unavailable");
});
