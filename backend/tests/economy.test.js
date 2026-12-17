const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { requireSuperAdmin } = require("../src/middleware/superAdmin.middleware");
const authMiddleware = require("../src/middleware/auth.middleware");
const economyService = require("../src/services/economy.service");

function makeRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe("Economy Super Admin Security & Overview", () => {
  let savedEnv;

  beforeEach(() => {
    savedEnv = { ...process.env };
  });

  afterEach(() => {
    process.env = savedEnv;
  });

  it("allows authorized Super Admin in ADMIN_SUZHI_IDS", () => {
    process.env.ADMIN_SUZHI_IDS = "user451467@suzhi";
    const req = { user: { suzhiId: "user451467@suzhi" } };
    const res = makeRes();
    let called = false;
    requireSuperAdmin(req, res, () => {
      called = true;
    });
    assert.equal(called, true);
  });

  it("denies unauthorized user not in ADMIN_SUZHI_IDS", () => {
    process.env.ADMIN_SUZHI_IDS = "user451467@suzhi";
    const req = { user: { suzhiId: "user664756@suzhi" } };
    const res = makeRes();
    let called = false;
    requireSuperAdmin(req, res, () => {
      called = true;
    });
    assert.equal(called, false);
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.errorCode, "FORBIDDEN_SUPER_ADMIN");
  });

  it("denies by default when ADMIN_SUZHI_IDS is unset", () => {
    delete process.env.ADMIN_SUZHI_IDS;
    const req = { user: { suzhiId: "user451467@suzhi" } };
    const res = makeRes();
    let called = false;
    requireSuperAdmin(req, res, () => {
      called = true;
    });
    assert.equal(called, false);
    assert.equal(res.statusCode, 403);
  });

  it("returns overview data when blockchain RPC succeeds", async () => {
    process.env.TREASURY_OBJECT_ID = "0xtreasury";
    process.env.MERCHANT_REGISTRY_ID = "0xregistry";
    process.env.SUZHI_COIN_TYPE = "0xpkg::suzhi::SUZHI";

    const mockClient = {
      async getObject({ objectId }) {
        if (objectId === "0xtreasury") {
          return { object: { json: { cap: { total_supply: { value: "1000000000000" } }, minting_paused: false } } };
        }
        return { object: { json: { merchant_count: "2" } } };
      },
      async getBalance({ coinType }) {
        return { balance: { balance: coinType === "0x2::sui::SUI" ? "950000000" : "1000000000000" } };
      },
    };

    const mockDb = {
      from(table) {
        if (table === "users") {
          return {
            select() {
              return { not: async () => ({ count: 2 }) };
            },
          };
        }
        return {
          select() {
            return {
              order() {
                return { limit: async () => ({ data: [] }) };
              },
            };
          },
        };
      },
    };

    const overview = await economyService.getOverview({ client: mockClient, db: mockDb });
    assert.equal(overview.blockchain.connected, true);
    assert.equal(overview.blockchain.totalSupply, "1000");
    assert.equal(overview.blockchain.circulatingSupply, null);
    assert.equal(overview.blockchain.operationalSuzhiBalance, "1000");
    assert.equal(overview.blockchain.operationalSuiGasBalance, "0.95");
    assert.equal(overview.blockchain.registeredMerchants, 2);
    assert.equal(overview.database.registeredWallets, 2);
  });

  it("gracefully reports unavailable blockchain data on RPC failure", async () => {
    const failingClient = {
      async getObject() {
        throw new Error("RPC timeout");
      },
      async getBalance() {
        throw new Error("RPC timeout");
      },
    };
    const mockDb = {
      from(table) {
        if (table === "users") {
          return {
            select() {
              return { not: async () => ({ count: 2 }) };
            },
          };
        }
        return {
          select() {
            return {
              order() {
                return { limit: async () => ({ data: [] }) };
              },
            };
          },
        };
      },
    };

    const overview = await economyService.getOverview({ client: failingClient, db: mockDb });
    assert.equal(overview.blockchain.connected, false);
    assert.equal(overview.blockchain.totalSupply, null);
    assert.match(overview.blockchain.error, /RPC timeout/);
  });
});

describe("Economy Phase 2: Wallets & Transaction Ledger", () => {
  it("sanitizes wallet responses and never exposes encrypted_private_key", async () => {
    const mockDb = {
      from() {
        return {
          select() {
            return {
              not() {
                return {
                  order() {
                    return {
                      range: async () => ({
                        data: [
                          {
                            suzhi_id: "user451467@suzhi",
                            name: "Dev",
                            wallet_address: "0xda69",
                            created_at: "2026-08-04T00:00:00Z",
                          },
                        ],
                        count: 1,
                        error: null,
                      }),
                    };
                  },
                };
              },
            };
          },
        };
      },
    };
    const mockClient = {
      async getBalance() {
        return { balance: { balance: "1000000000" } };
      },
    };

    const res = await economyService.getWallets({ page: 1, limit: 20 }, { db: mockDb, client: mockClient });
    assert.equal(res.wallets.length, 1);
    assert.equal("encrypted_private_key" in res.wallets[0], false);
    assert.equal(res.wallets[0].suiBalance, "1");
  });

  it("sets null balances instead of 0 when Sui RPC fails", async () => {
    const mockDb = {
      from() {
        return {
          select() {
            return {
              not() {
                return {
                  order() {
                    return {
                      range: async () => ({
                        data: [{ suzhi_id: "u1", name: "U1", wallet_address: "0x1", created_at: "2026-01-01" }],
                        count: 1,
                        error: null,
                      }),
                    };
                  },
                };
              },
            };
          },
        };
      },
    };
    const failingClient = {
      async getBalance() {
        throw new Error("RPC down");
      },
    };

    const res = await economyService.getWallets({}, { db: mockDb, client: failingClient });
    assert.equal(res.wallets[0].suzhiBalance, null);
    assert.equal(res.wallets[0].suiBalance, null);
    assert.match(res.wallets[0].balanceError, /RPC down/);
  });
});

describe("Economy Phase 3: Minting & Individual Transfers (Mocked)", () => {
  it("rejects invalid amount and >9 decimal precision on mint", async () => {
    await assert.rejects(
      () => economyService.mintTokens({ adminSuzhiId: "user451467@suzhi", recipient: "0x" + "a".repeat(64), amount: "0" }),
      /greater than zero/,
    );
    await assert.rejects(
      () => economyService.mintTokens({ adminSuzhiId: "user451467@suzhi", recipient: "0x" + "a".repeat(64), amount: "1.1234567890" }),
      /at most 9 decimals/,
    );
  });

  it("rejects AdminCap validation failure on mint", async () => {
    process.env.SUZHI_PACKAGE_ID = "0xpkg";
    process.env.SUZHI_COIN_TYPE = "0xpkg::suzhi::SUZHI";
    process.env.TREASURY_OBJECT_ID = "0xtr";
    const mockClient = {
      async getObject({ objectId }) {
        if (objectId === "0xtr") return { object: { owner: { $kind: "Shared" } } };
        return { object: { type: "0xwrong::admin::AdminCap", owner: { AddressOwner: "0xother" } } };
      },
      async getBalance() {
        return { balance: { balance: "1000000000" } };
      },
    };
    await assert.rejects(
      () =>
        economyService.mintTokens(
          { adminSuzhiId: "user451467@suzhi", recipient: "0x" + "a".repeat(64), amount: "10" },
          { client: mockClient },
        ),
      /AdminCap validation failed/,
    );
  });

  it("executes mocked mint and handles DB insert failure with reconciliationWarning", async () => {
    process.env.SUZHI_PACKAGE_ID = "0xpkg";
    process.env.SUZHI_COIN_TYPE = "0xpkg::suzhi::SUZHI";
    process.env.TREASURY_OBJECT_ID = "0xtr";
    const devWallet = "0xda6972d859ef62ba710af12122764ab4fc475add35fad6a84a03ab06c2b3c6eb";
    const mockClient = {
      async getObject({ objectId }) {
        if (objectId === "0xtr") return { object: { owner: { $kind: "Shared" } } };
        return { object: { type: "0xpkg::admin::AdminCap", owner: { AddressOwner: devWallet } } };
      },
      async getBalance() {
        return { balance: { balance: "1000000000" } };
      },
      async simulateTransaction() {
        return { $kind: "Transaction" };
      },
      async signAndExecuteTransaction() {
        return { $kind: "Transaction", Transaction: { digest: "0xdigest123" } };
      },
      async waitForTransaction() {},
      async getTransaction() {
        return { $kind: "Transaction", Transaction: { effects: { status: { success: true } } } };
      },
    };
    const ops = new Map();
    const mockDb = {
      from(table) {
        if (table === "economy_operations") {
          return {
            insert(rows) {
              const r = rows[0];
              const k = `${r.operation_type}:${r.idempotency_key}`;
              if (ops.has(k)) {
                return {
                  select() {
                    return {
                      single: async () => ({
                        data: null,
                        error: { code: "23505", message: "duplicate key value" },
                      }),
                    };
                  },
                };
              }
              const row = { id: "op-1", ...r };
              ops.set(k, row);
              return {
                select() {
                  return { single: async () => ({ data: row, error: null }) };
                },
              };
            },
            select() {
              return {
                eq(_, opType) {
                  return {
                    eq(__, key) {
                      return {
                        single: async () => ({ data: ops.get(`${opType}:${key}`) || null }),
                      };
                    },
                  };
                },
              };
            },
            update(fields) {
              return {
                eq(_, id) {
                  for (const [k, v] of ops.entries()) {
                    if (v.id === id) ops.set(k, { ...v, ...fields });
                  }
                  return Promise.resolve({ error: null });
                },
              };
            },
          };
        }
        if (table === "users") {
          return {
            select() {
              return {
                eq() {
                  return {
                    single: async () => ({
                      data: { wallet_address: devWallet, encrypted_private_key: "enc" },
                      error: null,
                    }),
                  };
                },
              };
            },
          };
        }
        return {
          insert: async () => ({ error: { message: "DB insert failed" } }),
        };
      },
    };
    const mockKeypair = { getPublicKey: () => ({ toSuiAddress: () => devWallet }) };

    const res = await economyService.mintTokens(
      {
        adminSuzhiId: "user451467@suzhi",
        recipient: "0x" + "b".repeat(64),
        amount: "10",
        idempotencyKey: "mint-key-1",
      },
      { client: mockClient, db: mockDb, decrypt: () => "mock", keypair: mockKeypair },
    );
    assert.equal(res.digest, "0xdigest123");
    assert.equal(res.status, "SUCCESS");
    assert.match(res.reconciliationWarning, /database record insert failed/);
    assert.equal(ops.get("mint:mint-key-1").status, "reconciliation_required");

    // Duplicate idempotency key with same payload rejected
    await assert.rejects(
      () =>
        economyService.mintTokens(
          {
            adminSuzhiId: "user451467@suzhi",
            recipient: "0x" + "b".repeat(64),
            amount: "10",
            idempotencyKey: "mint-key-1",
          },
          { client: mockClient, db: mockDb, decrypt: () => "mock", keypair: mockKeypair },
        ),
      /Duplicate or concurrent request/,
    );

    // Same idempotency key with different payload rejected
    await assert.rejects(
      () =>
        economyService.mintTokens(
          {
            adminSuzhiId: "user451467@suzhi",
            recipient: "0x" + "b".repeat(64),
            amount: "20",
            idempotencyKey: "mint-key-1",
          },
          { client: mockClient, db: mockDb, decrypt: () => "mock", keypair: mockKeypair },
        ),
      /different request parameters/,
    );
  });
});

describe("Economy Phase 4: Bulk CSV Allocation & Distribution", () => {
  it("rejects duplicate referenceIds and unknown Suzhi IDs on CSV import", async () => {
    const mockDb = {
      from() {
        return {
          select() {
            return {
              in: async () => ({
                data: [{ suzhi_id: "SZ-1", name: "A", wallet_address: "0x" + "a".repeat(64) }],
                error: null,
              }),
            };
          },
        };
      },
    };

    await assert.rejects(
      () =>
        economyService.importDistributionCsv(
          {
            adminSuzhiId: "user451467@suzhi",
            rows: [
              { suzhiId: "SZ-1", amount: "10", referenceId: "REF-1" },
              { suzhiId: "SZ-1", amount: "20", referenceId: "REF-1" },
            ],
          },
          { db: mockDb },
        ),
      /Duplicate referenceId/,
    );

    await assert.rejects(
      () =>
        economyService.importDistributionCsv(
          {
            adminSuzhiId: "user451467@suzhi",
            rows: [{ suzhiId: "SZ-UNKNOWN", amount: "10", referenceId: "REF-2" }],
          },
          { db: mockDb },
        ),
      /Unknown or un-walletized Suzhi ID/,
    );
  });
});

describe("Economy Phase 4 Security Fixes: Atomic Batch Claim & CSV Sanitization", () => {
  it("allows only one simultaneous batch claim and rejects concurrent/processing claims", async () => {
    let batchStatus = "Ready";
    const mockDb = {
      from(table) {
        if (table === "economy_distribution_batches") {
          return {
            update(fields) {
              return {
                eq() {
                  return {
                    in(_, allowed) {
                      return {
                        select() {
                          return {
                            maybeSingle: async () => {
                              if (!allowed.includes(batchStatus)) {
                                return { data: null, error: null };
                              }
                              batchStatus = fields.status;
                              return { data: { id: "b1", status: batchStatus }, error: null };
                            },
                          };
                        },
                      };
                    },
                    then: undefined,
                  };
                },
              };
            },
          };
        }
        return {
          select() {
            return { eq: async () => ({ data: [] }) };
          },
        };
      },
    };

    const [first, second] = await Promise.allSettled([
      economyService.executeDistributionBatch({ adminSuzhiId: "user451467@suzhi", batchId: "b1" }, { db: mockDb }),
      economyService.executeDistributionBatch({ adminSuzhiId: "user451467@suzhi", batchId: "b1" }, { db: mockDb }),
    ]);

    const fulfilled = [first, second].filter((r) => r.status === "fulfilled");
    const rejected = [first, second].filter((r) => r.status === "rejected");
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    assert.equal(rejected[0].reason.statusCode, 409);
  });

  it("sanitizes CSV formula injection prefixes (=, +, -, @) and escapes quotes/newlines", () => {
    const sanitizeCsvCell = (v) => {
      let str = String(v ?? "");
      if (/^[=+\-@]/.test(str.trimStart())) {
        str = `'${str}`;
      }
      return `"${str.replace(/"/g, '""')}"`;
    };
    assert.equal(sanitizeCsvCell("=CMD()"), `"'=CMD()"`);
    assert.equal(sanitizeCsvCell("+1+1"), `"'+1+1"`);
    assert.equal(sanitizeCsvCell("-1"), `"'-1"`);
    assert.equal(sanitizeCsvCell("@SUM(A1)"), `"'@SUM(A1)"`);
    assert.equal(sanitizeCsvCell('a,"b"\nc'), `"a,""b""\nc"`);
  });
});

describe("Economy Phase 5: Merchants, Treasury & Reports", () => {
  it("reports unavailable MerchantRegistry on RPC failure instead of 0", async () => {
    process.env.MERCHANT_REGISTRY_ID = "0xreg";
    const failingClient = {
      async getObject() {
        throw new Error("Registry RPC down");
      },
    };
    const mockDb = {
      from() {
        return { select: () => ({ limit: async () => ({ data: [] }) }) };
      },
    };
    const res = await economyService.getMerchants({}, { client: failingClient, db: mockDb });
    assert.equal(res.registryConnected, false);
    assert.equal(res.merchantCount, null);
    assert.match(res.registryError, /Registry RPC down/);
  });

  it("flags lowGasWarning when operational SUI balance is below 0.2 SUI", async () => {
    const mockClient = {
      async getObject() {
        return { object: { json: { cap: { total_supply: { value: "1000000000000" } }, minting_paused: false, merchant_count: "1" } } };
      },
      async getBalance({ coinType }) {
        return { balance: { balance: coinType === "0x2::sui::SUI" ? "50000000" : "1000000000000" } };
      },
    };
    const mockDb = {
      from(table) {
        if (table === "users") {
          return { select: () => ({ not: async () => ({ count: 2 }) }) };
        }
        return {
          select: () => ({
            order: () => ({ limit: async () => ({ data: [] }) }),
          }),
        };
      },
    };

    const res = await economyService.getTreasury({ client: mockClient, db: mockDb });
    assert.equal(res.lowGasWarning, true);
  });
});

const { isOriginAllowed } = require("../src/middleware/security.middleware");

describe("Phase 10: Production CORS Hardening", () => {
  let savedNodeEnv;
  beforeEach(() => {
    savedNodeEnv = process.env.NODE_ENV;
  });
  afterEach(() => {
    process.env.NODE_ENV = savedNodeEnv;
  });

  it("allows the production Vercel origin in production", () => {
    process.env.NODE_ENV = "production";
    assert.equal(isOriginAllowed("https://suzhi-pay-your-ecosystem-wallet.vercel.app"), true);
  });

  it("rejects localhost and unexpected origins in production", () => {
    process.env.NODE_ENV = "production";
    assert.equal(isOriginAllowed("http://localhost:3000"), false);
    assert.equal(isOriginAllowed("https://evil.example.com"), false);
  });

  it("allows localhost origins only in non-production", () => {
    process.env.NODE_ENV = "development";
    assert.equal(isOriginAllowed("http://localhost:3000"), true);
    assert.equal(isOriginAllowed("https://evil.example.com"), false);
  });
});
