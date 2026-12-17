const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const env = require("../src/config/env");
const authMiddleware = require("../src/middleware/auth.middleware");

function createMockReq(headers = {}) {
  return { headers };
}

test("authMiddleware rejects missing Authorization header with 401", () => {
  const req = createMockReq();
  let capturedErr = null;
  authMiddleware(req, {}, (err) => {
    capturedErr = err;
  });
  assert.ok(capturedErr);
  assert.equal(capturedErr.statusCode, 401);
});

test("authMiddleware rejects invalid JWT with 401 INVALID_TOKEN", () => {
  const req = createMockReq({ authorization: "Bearer invalid.jwt.token" });
  let capturedErr = null;
  authMiddleware(req, {}, (err) => {
    capturedErr = err;
  });
  assert.ok(capturedErr);
  assert.equal(capturedErr.statusCode, 401);
  assert.equal(capturedErr.errorCode, "INVALID_TOKEN");
});

test("authMiddleware rejects expired JWT with 401 TOKEN_EXPIRED", () => {
  const expiredToken = jwt.sign(
    { suzhiId: "suzhi_test_1", phone: "+919876543210" },
    env.JWT_SECRET,
    { expiresIn: -10 }
  );
  const req = createMockReq({ authorization: `Bearer ${expiredToken}` });
  let capturedErr = null;
  authMiddleware(req, {}, (err) => {
    capturedErr = err;
  });
  assert.ok(capturedErr);
  assert.equal(capturedErr.statusCode, 401);
  assert.equal(capturedErr.errorCode, "TOKEN_EXPIRED");
});

test("authMiddleware accepts valid JWT and populates req.user", () => {
  const validToken = jwt.sign(
    { suzhiId: "suzhi_test_1", phone: "+919876543210" },
    env.JWT_SECRET,
    { expiresIn: "5m" }
  );
  const req = createMockReq({ authorization: `Bearer ${validToken}` });
  let capturedErr = null;
  authMiddleware(req, {}, (err) => {
    capturedErr = err;
  });
  assert.equal(capturedErr, undefined);
  assert.equal(req.user.suzhiId, "suzhi_test_1");
});
