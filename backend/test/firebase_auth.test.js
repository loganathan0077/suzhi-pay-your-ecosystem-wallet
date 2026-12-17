const test = require("node:test");
const assert = require("node:assert/strict");

const firebaseAuthMiddleware = require("../src/middleware/firebaseAuth.middleware");
const authService = require("../src/services/auth.service");
const supabase = require("../src/database/supabaseClient");

test("firebaseAuthMiddleware rejects missing Bearer token with 401", async () => {
  let capturedErr = null;
  await firebaseAuthMiddleware({ headers: {} }, {}, (err) => {
    capturedErr = err;
  });
  assert.ok(capturedErr);
  assert.equal(capturedErr.statusCode, 401);
});

test("authService.loginWithFirebase rejects Google user without verified phone", async () => {
  const origFrom = supabase.from;
  supabase.from = () => ({
    select() {
      return {
        or() {
          return {
            maybeSingle: async () => ({ data: null, error: null }),
          };
        },
      };
    },
  });

  try {
    await assert.rejects(
      () =>
        authService.loginWithFirebase({
          uid: "google_uid_1",
          phoneNumber: null,
          email: "user@example.com",
          signInProvider: "google.com",
        }),
      /Phone verification required/
    );
  } finally {
    supabase.from = origFrom;
  }
});

test("authService.loginWithFirebase returns existing account without creating duplicate wallet", async () => {
  const origFrom = supabase.from;
  let insertCalled = false;

  supabase.from = () => ({
    select() {
      return {
        or() {
          return {
            maybeSingle: async () => ({
              data: {
                suzhi_id: "suzhi_existing_fb",
                phone_number: "+919876543210",
                name: "Aarav",
                wallet_address: "0xexisting",
                wallet_status: "active",
              },
              error: null,
            }),
          };
        },
      };
    },
    insert() {
      insertCalled = true;
      return {};
    },
  });

  try {
    const result = await authService.loginWithFirebase({
      uid: "fb_uid_1",
      phoneNumber: "+919876543210",
      signInProvider: "phone",
    });
    assert.equal(insertCalled, false);
    assert.equal(result.suzhiId, "suzhi_existing_fb");
    assert.equal(result.walletStatus, "active");
    assert.ok(result.accessToken);
  } finally {
    supabase.from = origFrom;
  }
});

test("authService.linkGoogleAccount rejects Google UID already linked to another account", async () => {
  const origFrom = supabase.from;
  supabase.from = () => ({
    select() {
      return {
        eq() {
          return {
            maybeSingle: async () => ({
              data: { suzhi_id: "suzhi_other" },
              error: null,
            }),
          };
        },
      };
    },
  });

  try {
    await assert.rejects(
      () => authService.linkGoogleAccount("suzhi_me", { uid: "google_uid_taken" }),
      /already linked/
    );
  } finally {
    supabase.from = origFrom;
  }
});
