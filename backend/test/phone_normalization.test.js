const test = require("node:test");
const assert = require("node:assert/strict");

const { getEquivalentPhoneFormats } = require("../src/utils/phone");
const authService = require("../src/services/auth.service");
const supabase = require("../src/database/supabaseClient");

test("getEquivalentPhoneFormats handles Indian 10-digit, +91 E.164, and international numbers", () => {
  assert.deepEqual(getEquivalentPhoneFormats("+919876543210"), [
    "+919876543210",
    "9876543210",
  ]);
  assert.deepEqual(getEquivalentPhoneFormats("9876543210"), [
    "9876543210",
    "+919876543210",
  ]);
  assert.deepEqual(getEquivalentPhoneFormats("+14155552671"), ["+14155552671"]);
});

test("loginWithFirebase resolves existing 10-digit stored user from +91 Firebase phone", async () => {
  const origFrom = supabase.from;
  let queriedCandidates = null;

  supabase.from = () => ({
    select() {
      return {
        or() {
          return { maybeSingle: async () => ({ data: null, error: null }) };
        },
        in(_col, vals) {
          queriedCandidates = vals;
          return Promise.resolve({
            data: [
              {
                suzhi_id: "user614392@suzhi",
                name: "Main",
                phone_number: "9876543210",
                wallet_status: "active",
              },
            ],
            error: null,
          });
        },
      };
    },
  });

  try {
    const res = await authService.loginWithFirebase({
      uid: "fb_uid_main",
      phoneNumber: "+919876543210",
      signInProvider: "phone",
    });
    assert.deepEqual(queriedCandidates, ["+919876543210", "9876543210"]);
    assert.equal(res.suzhiId, "user614392@suzhi");
    assert.equal(res.name, "Main");
  } finally {
    supabase.from = origFrom;
  }
});

test("loginWithFirebase rejects with 409 when multiple users match", async () => {
  const origFrom = supabase.from;
  supabase.from = () => ({
    select() {
      return {
        or() {
          return { maybeSingle: async () => ({ data: null, error: null }) };
        },
        in() {
          return Promise.resolve({
            data: [{ suzhi_id: "u1" }, { suzhi_id: "u2" }],
            error: null,
          });
        },
      };
    },
  });

  try {
    await assert.rejects(
      () =>
        authService.loginWithFirebase({
          uid: "fb_uid_dup",
          phoneNumber: "+919876543210",
          signInProvider: "phone",
        }),
      (err) => err.statusCode === 409
    );
  } finally {
    supabase.from = origFrom;
  }
});
