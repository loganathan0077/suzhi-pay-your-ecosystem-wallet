const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const walletService = require("../src/services/wallet.service");

describe("WalletService Transfer Validation", () => {
  it("parses valid SUZHI amounts up to 9 decimals without rounding", () => {
    assert.equal(walletService.parseAmountToBaseUnits("10"), 10_000_000_000n);
    assert.equal(walletService.parseAmountToBaseUnits("1.25"), 1_250_000_000n);
    assert.equal(walletService.parseAmountToBaseUnits("0.000000001"), 1n);
  });

  it("rejects invalid amounts, zero, negative, or >9 decimals", () => {
    assert.throws(() => walletService.parseAmountToBaseUnits("0"), /greater than zero/);
    assert.throws(() => walletService.parseAmountToBaseUnits("-5"), /Invalid transfer amount/);
    assert.throws(() => walletService.parseAmountToBaseUnits("1.1234567890"), /at most 9 decimals/);
    assert.throws(() => walletService.parseAmountToBaseUnits("abc"), /Invalid transfer amount/);
  });

  it("rejects invalid recipient Sui addresses", async () => {
    await assert.rejects(
      () => walletService.transfer("user451467@suzhi", "invalid-address", "10"),
      /Invalid recipient Sui wallet address/,
    );
  });
});
