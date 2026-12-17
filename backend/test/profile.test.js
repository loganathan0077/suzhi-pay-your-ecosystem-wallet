const test = require("node:test");
const assert = require("node:assert/strict");

const userController = require("../src/controllers/user.controller");
const userService = require("../src/services/user.service");

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("updateProfile rejects User A updating User B with 403", async () => {
  const req = {
    params: { suzhiId: "suzhi_user_b" },
    user: { suzhiId: "suzhi_user_a" },
    body: { name: "Hacker" },
  };
  let capturedErr = null;
  await userController.updateProfile(req, createMockRes(), (err) => {
    capturedErr = err;
  });
  assert.ok(capturedErr);
  assert.equal(capturedErr.statusCode, 403);
});

test("updateProfile rejects empty or invalid name with 400", async () => {
  for (const badName of ["", "   ", "A", 12345, "x".repeat(81)]) {
    const req = {
      params: { suzhiId: "suzhi_user_a" },
      user: { suzhiId: "suzhi_user_a" },
      body: { name: badName },
    };
    let capturedErr = null;
    await userController.updateProfile(req, createMockRes(), (err) => {
      capturedErr = err;
    });
    assert.ok(capturedErr);
    assert.equal(capturedErr.statusCode, 400);
  }
});

test("updateProfile returns 404 when user does not exist", async () => {
  const original = userService.updateProfile;
  userService.updateProfile = async () => {
    throw new Error("User not found");
  };
  try {
    const req = {
      params: { suzhiId: "suzhi_unknown" },
      user: { suzhiId: "suzhi_unknown" },
      body: { name: "Valid Name" },
    };
    let capturedErr = null;
    await userController.updateProfile(req, createMockRes(), (err) => {
      capturedErr = err;
    });
    assert.ok(capturedErr);
    assert.equal(capturedErr.statusCode, 404);
  } finally {
    userService.updateProfile = original;
  }
});

test("updateProfile returns 200 with updated profile on valid request", async () => {
  const original = userService.updateProfile;
  userService.updateProfile = async (suzhiId, name) => ({
    name,
    suzhiId,
    status: "Verified",
    photoUrl: "https://example.com/avatar.png",
    unreadNotifications: 0,
  });
  try {
    const req = {
      params: { suzhiId: "suzhi_user_a" },
      user: { suzhiId: "suzhi_user_a" },
      body: { name: "  Aarav Kumar  " },
    };
    const res = createMockRes();
    let capturedErr = null;
    await userController.updateProfile(req, res, (err) => {
      capturedErr = err;
    });
    assert.equal(capturedErr, null);
    assert.equal(res.body.success, true);
    assert.equal(res.body.profile.name, "Aarav Kumar");
    assert.equal(res.body.profile.suzhiId, "suzhi_user_a");
  } finally {
    userService.updateProfile = original;
  }
});
