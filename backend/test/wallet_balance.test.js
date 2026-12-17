const test = require("node:test");
const assert = require("node:assert/strict");

const walletService = require("../src/services/wallet.service");
const walletController = require("../src/controllers/wallet.controller");
const supabase = require("../src/database/supabaseClient");
const blockchain = require("../src/blockchain");

test("walletService.getBalance always uses user's own wallet_address even for +910000000000", async () => {
  const prevDev = process.env.DEV_LOGIN_ENABLED;
  process.env.DEV_LOGIN_ENABLED = "true";

  const origFrom = supabase.from;
  const origGetBalance = blockchain.getBalance;
  let queriedAddress = null;

  supabase.from = () => ({
    select() {
      return {
        eq() {
          return {
            single: async () => ({
              data: {
                suzhi_id: "user614392@suzhi",
                wallet_address: "0x84ab235e9c5e9d52c97da09f6608ac4d5f1a0cb08401c2dd000972ca101f9072",
                phone_number: "+910000000000",
              },
              error: null,
            }),
          };
        },
      };
    },
  });

  blockchain.getBalance = async (addr) => {
    queriedAddress = addr;
    return { balanceFormatted: "0", balanceBaseUnits: "0" };
  };

  try {
    const res = await walletService.getBalance("user614392@suzhi");
    assert.equal(
      queriedAddress,
      "0x84ab235e9c5e9d52c97da09f6608ac4d5f1a0cb08401c2dd000972ca101f9072"
    );
    assert.equal(res.balanceFormatted, "0");
  } finally {
    supabase.from = origFrom;
    blockchain.getBalance = origGetBalance;
    process.env.DEV_LOGIN_ENABLED = prevDev;
  }
});

test("walletController.getBalance rejects mismatched JWT and param suzhiId with 403", async () => {
  let capturedErr = null;
  await walletController.getBalance(
    { user: { suzhiId: "user451467@suzhi" }, params: { suzhiId: "user614392@suzhi" } },
    {},
    (err) => {
      capturedErr = err;
    }
  );
  assert.ok(capturedErr);
  assert.equal(capturedErr.statusCode, 403);
});

test("walletController.getBalance succeeds when JWT and param suzhiId match", async () => {
  const origGetBalance = walletService.getBalance;
  walletService.getBalance = async (id) => ({ balanceFormatted: id === "user614392@suzhi" ? "0" : "999" });

  let jsonPayload = null;
  try {
    await walletController.getBalance(
      { user: { suzhiId: "user614392@suzhi" }, params: { suzhiId: "user614392@suzhi" } },
      { json: (p) => { jsonPayload = p; } },
      (err) => { if (err) throw err; }
    );
    assert.equal(jsonPayload.success, true);
    assert.equal(jsonPayload.balance, "0");
  } finally {
    walletService.getBalance = origGetBalance;
  }
});
