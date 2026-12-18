const test = require("node:test");
const assert = require("node:assert/strict");

const userService = require("../src/services/user.service");
const notificationService = require("../src/services/notification.service");
const walletController = require("../src/controllers/wallet.controller");
const supabase = require("../src/database/supabaseClient");

test("identity mapping returns exact suzhi_id, name, and wallet_address for Main and New User", async () => {
  const origFrom = supabase.from;
  const origGetNotifications = notificationService.getNotifications;
  notificationService.getNotifications = async () => [];

  const db = {
    "user451467@suzhi": {
      suzhi_id: "user451467@suzhi",
      name: "Main",
      wallet_address: "0xda6972d859ef62ba710af12122764ab4fc475add35fad6a84a03ab06c2b3c6eb",
      photo_url: null,
    },
    "user614392@suzhi": {
      suzhi_id: "user614392@suzhi",
      name: "New User",
      wallet_address: "0x84ab235e9c5e9d52c97da09f6608ac4d5f1a0cb08401c2dd000972ca101f9072",
      photo_url: null,
    },
  };

  supabase.from = () => ({
    select() {
      return {
        eq(_col, val) {
          return {
            single: async () => ({ data: db[val] || null, error: null }),
          };
        },
      };
    },
  });

  try {
    const mainProfile = await userService.getProfile("user451467@suzhi");
    assert.equal(mainProfile.name, "Main");
    assert.equal(
      mainProfile.walletAddress,
      "0xda6972d859ef62ba710af12122764ab4fc475add35fad6a84a03ab06c2b3c6eb"
    );

    const newUserProfile = await userService.getProfile("user614392@suzhi");
    assert.equal(newUserProfile.name, "New User");
    assert.equal(
      newUserProfile.walletAddress,
      "0x84ab235e9c5e9d52c97da09f6608ac4d5f1a0cb08401c2dd000972ca101f9072"
    );
  } finally {
    supabase.from = origFrom;
    notificationService.getNotifications = origGetNotifications;
  }
});

test("walletController.getBalance rejects cross-account identity mismatch with 403", async () => {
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
