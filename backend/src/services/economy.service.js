const crypto = require("crypto");
const supabase = require("../database/supabaseClient");
const { SuiGrpcClient } = require("@mysten/sui/grpc");
const { Transaction } = require("@mysten/sui/transactions");
const { Ed25519Keypair } = require("@mysten/sui/keypairs/ed25519");
const cryptoUtils = require("../utils/crypto");
const walletService = require("./wallet.service");

const DEFAULT_DEV_WALLET = "0xda6972d859ef62ba710af12122764ab4fc475add35fad6a84a03ab06c2b3c6eb";
const DEFAULT_ADMIN_CAP_ID = "0xad54be13180b3ba36b8344e248c67b0bc944f3e3c75ac36d67c6d22123b4f013";

function formatBaseUnits(value) {
  const v = BigInt(value || 0);
  const s = v.toString().padStart(10, "0");
  const whole = s.slice(0, -9);
  const frac = s.slice(-9).replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole;
}

class EconomyService {
  async getOverview(options = {}) {
    const network = process.env.SUI_NETWORK || "testnet";
    const baseUrl = process.env.SUI_RPC_URL || "https://fullnode.testnet.sui.io:443";
    const coinType = process.env.SUZHI_COIN_TYPE || null;
    const treasuryId = process.env.TREASURY_OBJECT_ID || null;
    const merchantRegistryId = process.env.MERCHANT_REGISTRY_ID || null;
    const operationalWallet = process.env.DEVELOPER_WALLET_ADDRESS || DEFAULT_DEV_WALLET;

    const client = options.client || new SuiGrpcClient({ network, baseUrl });

    let blockchainConnected = false;
    let totalSupply = null;
    let mintingPaused = null;
    let registeredMerchants = null;
    let operationalSuzhiBalance = null;
    let operationalSuiGasBalance = null;
    let blockchainError = null;

    try {
      const [treasuryRes, merchantRes, suzhiBalRes, suiBalRes] = await Promise.all([
        treasuryId
          ? client.getObject({ objectId: treasuryId, include: { json: true } })
          : Promise.resolve(null),
        merchantRegistryId
          ? client.getObject({ objectId: merchantRegistryId, include: { json: true } })
          : Promise.resolve(null),
        coinType
          ? client.getBalance({ owner: operationalWallet, coinType })
          : Promise.resolve(null),
        client.getBalance({ owner: operationalWallet, coinType: "0x2::sui::SUI" }),
      ]);

      blockchainConnected = true;

      const totalSupplyRaw = treasuryRes?.object?.json?.cap?.total_supply?.value;
      if (totalSupplyRaw !== undefined) {
        totalSupply = formatBaseUnits(totalSupplyRaw);
      }
      if (treasuryRes?.object?.json?.minting_paused !== undefined) {
        mintingPaused = Boolean(treasuryRes.object.json.minting_paused);
      }

      const merchantCountRaw = merchantRes?.object?.json?.merchant_count;
      if (merchantCountRaw !== undefined) {
        registeredMerchants = Number(merchantCountRaw);
      }

      if (suzhiBalRes) {
        const raw = suzhiBalRes?.balance?.balance ?? suzhiBalRes?.totalBalance ?? 0;
        operationalSuzhiBalance = formatBaseUnits(raw);
      }

      if (suiBalRes) {
        const raw = suiBalRes?.balance?.balance ?? suiBalRes?.totalBalance ?? 0;
        operationalSuiGasBalance = formatBaseUnits(raw);
      }
    } catch (err) {
      blockchainConnected = false;
      blockchainError = err && err.message ? err.message : "Blockchain RPC unavailable";
    }

    const db = options.db || supabase;

    const [{ count: registeredWallets }, { data: recentTransactions }] = await Promise.all([
      db
        .from("users")
        .select("suzhi_id", { count: "exact", head: true })
        .not("wallet_address", "is", null),
      db
        .from("transactions")
        .select(
          "id, digest, sender_wallet, receiver_wallet, sender_id, receiver_id, amount, coin_type, status, created_at, confirmed_at",
        )
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    return {
      network,
      blockchain: {
        connected: blockchainConnected,
        error: blockchainError,
        totalSupply,
        circulatingSupply: null, // Not assumed without full holder indexer
        treasurySuzhiBalance: "0", // Treasury<SUZHI> holds TreasuryCap, not minted Coin<SUZHI>
        mintingPaused,
        operationalWallet,
        operationalSuzhiBalance,
        operationalSuiGasBalance,
        registeredMerchants,
      },
      database: {
        registeredWallets: registeredWallets ?? 0,
        recentTransactions: recentTransactions || [],
      },
    };
  }

  async getWallets({ page = 1, limit = 20, search = "" } = {}, options = {}) {
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const from = (safePage - 1) * safeLimit;
    const to = from + safeLimit - 1;

    const db = options.db || supabase;
    let query = db
      .from("users")
      .select("suzhi_id, name, wallet_address, created_at", { count: "exact" })
      .not("wallet_address", "is", null)
      .order("created_at", { ascending: false })
      .range(from, to);

    const trimmed = String(search || "").trim();
    if (trimmed) {
      query = query.or(
        `suzhi_id.ilike.%${trimmed}%,name.ilike.%${trimmed}%,wallet_address.ilike.%${trimmed}%`,
      );
    }

    const { data: users, count, error } = await query;
    if (error) {
      throw new Error(`Failed to fetch wallets: ${error.message}`);
    }

    const network = process.env.SUI_NETWORK || "testnet";
    const baseUrl = process.env.SUI_RPC_URL || "https://fullnode.testnet.sui.io:443";
    const coinType = process.env.SUZHI_COIN_TYPE || null;
    const client = options.client || new SuiGrpcClient({ network, baseUrl });

    const wallets = await Promise.all(
      (users || []).map(async (u) => {
        let suzhiBalance = null;
        let suiBalance = null;
        let balanceError = null;
        try {
          const [suzhiRes, suiRes] = await Promise.all([
            coinType
              ? client.getBalance({ owner: u.wallet_address, coinType })
              : Promise.resolve(null),
            client.getBalance({ owner: u.wallet_address, coinType: "0x2::sui::SUI" }),
          ]);
          if (suzhiRes) {
            suzhiBalance = formatBaseUnits(
              suzhiRes?.balance?.balance ?? suzhiRes?.totalBalance ?? 0,
            );
          }
          if (suiRes) {
            suiBalance = formatBaseUnits(suiRes?.balance?.balance ?? suiRes?.totalBalance ?? 0);
          }
        } catch (err) {
          balanceError = err && err.message ? err.message : "RPC unavailable";
        }
        return {
          suzhiId: u.suzhi_id,
          name: u.name,
          walletAddress: u.wallet_address,
          createdAt: u.created_at,
          suzhiBalance,
          suiBalance,
          balanceError,
        };
      }),
    );

    return {
      wallets,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: count ?? wallets.length,
      },
    };
  }

  async getTransactions(
    { page = 1, limit = 20, member = "", status = "", fromDate = "", toDate = "" } = {},
    options = {},
  ) {
    const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const from = (safePage - 1) * safeLimit;
    const to = from + safeLimit - 1;

    const db = options.db || supabase;
    let query = db
      .from("transactions")
      .select(
        "id, digest, sender_wallet, receiver_wallet, sender_id, receiver_id, amount, coin_type, status, created_at, confirmed_at",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    const m = String(member || "").trim();
    if (m) {
      query = query.or(
        `sender_id.ilike.%${m}%,receiver_id.ilike.%${m}%,sender_wallet.ilike.%${m}%,receiver_wallet.ilike.%${m}%`,
      );
    }
    if (status) {
      query = query.eq("status", status);
    }
    if (fromDate) {
      query = query.gte("created_at", fromDate);
    }
    if (toDate) {
      query = query.lte("created_at", toDate);
    }

    const { data, count, error } = await query;
    if (error) {
      throw new Error(`Failed to fetch transactions: ${error.message}`);
    }

    const transactions = (data || []).map((tx) => ({
      ...tx,
      confirmedOnChain: Boolean(tx.confirmed_at || tx.status === "SUCCESS"),
    }));

    return {
      transactions,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: count ?? transactions.length,
      },
    };
  }

  async resolveRecipientAddress(recipient, db = supabase) {
    const trimmed = String(recipient || "").trim();
    if (/^0x[0-9a-fA-F]{64}$/.test(trimmed)) {
      return trimmed;
    }
    const { data, error } = await db
      .from("users")
      .select("wallet_address")
      .eq("suzhi_id", trimmed)
      .single();
    if (error || !data?.wallet_address) {
      throw new Error("Invalid recipient: not a valid 0x address or registered Suzhi ID");
    }
    return data.wallet_address;
  }

  computeFingerprint(payload) {
    return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  }

  async acquireOperation(
    { idempotencyKey, operationType, fingerprint, initiatedBy, recipient, amount },
    db = supabase,
  ) {
    if (!idempotencyKey) return null;

    const { data: inserted, error: insertErr } = await db
      .from("economy_operations")
      .insert([
        {
          idempotency_key: idempotencyKey,
          operation_type: operationType,
          request_fingerprint: fingerprint,
          initiated_by: initiatedBy,
          recipient: String(recipient),
          amount: String(amount),
          status: "processing",
        },
      ])
      .select()
      .single();

    if (!insertErr && inserted) {
      return inserted;
    }

    if (insertErr && (insertErr.code === "23505" || /duplicate|unique/i.test(insertErr.message || ""))) {
      const { data: existing } = await db
        .from("economy_operations")
        .select("*")
        .eq("operation_type", operationType)
        .eq("idempotency_key", idempotencyKey)
        .single();

      if (existing && existing.request_fingerprint !== fingerprint) {
        throw new Error("Idempotency key reused with different request parameters");
      }
      throw new Error(
        `Duplicate or concurrent request already in state: ${existing?.status || "processing"}`,
      );
    }

    throw new Error(`Failed to acquire operation lock: ${insertErr?.message || "Unknown"}`);
  }

  async updateOperation(operationId, fields, db = supabase) {
    if (!operationId) return;
    await db
      .from("economy_operations")
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq("id", operationId);
  }

  async mintTokens(
    { adminSuzhiId, recipient, amount, category, reason, referenceId, idempotencyKey },
    options = {},
  ) {
    const amountBaseUnits = walletService.parseAmountToBaseUnits(amount);
    const db = options.db || supabase;
    const recipientAddress = await this.resolveRecipientAddress(recipient, db);
    const fingerprint = this.computeFingerprint({
      operationType: "mint",
      recipient: recipientAddress,
      amount: String(amount),
      category,
      reason,
      referenceId,
    });

    const op = await this.acquireOperation(
      {
        idempotencyKey,
        operationType: "mint",
        fingerprint,
        initiatedBy: adminSuzhiId,
        recipient: recipientAddress,
        amount,
      },
      db,
    );

    const network = process.env.SUI_NETWORK || "testnet";
    const baseUrl = process.env.SUI_RPC_URL || "https://fullnode.testnet.sui.io:443";
    const packageId = process.env.SUZHI_PACKAGE_ID;
    const coinType = process.env.SUZHI_COIN_TYPE;
    const treasuryId = process.env.TREASURY_OBJECT_ID;
    const adminCapId = process.env.ADMIN_CAP_ID || DEFAULT_ADMIN_CAP_ID;
    const developerWallet = process.env.DEVELOPER_WALLET_ADDRESS || DEFAULT_DEV_WALLET;
    const client = options.client || new SuiGrpcClient({ network, baseUrl });

    const [adminCapRes, treasuryRes, suiBal] = await Promise.all([
      client.getObject({ objectId: adminCapId, include: { owner: true } }),
      client.getObject({ objectId: treasuryId, include: { owner: true } }),
      client.getBalance({ owner: developerWallet, coinType: "0x2::sui::SUI" }),
    ]);

    if (
      adminCapRes?.object?.type !== `${packageId}::admin::AdminCap` ||
      adminCapRes?.object?.owner?.AddressOwner !== developerWallet
    ) {
      throw new Error("AdminCap validation failed");
    }
    if (treasuryRes?.object?.owner?.$kind !== "Shared") {
      throw new Error("Treasury validation failed");
    }
    const suiMist = BigInt(suiBal?.balance?.balance ?? suiBal?.totalBalance ?? 0);
    if (suiMist < 10_000_000n) {
      throw new Error("Insufficient SUI gas balance");
    }

    const tx = new Transaction();
    tx.setSender(developerWallet);
    tx.moveCall({
      target: `${packageId}::treasury::mint`,
      typeArguments: [coinType],
      arguments: [
        tx.object(adminCapId),
        tx.object(treasuryId),
        tx.pure.u64(amountBaseUnits),
        tx.pure.address(recipientAddress),
      ],
    });

    const sim = await client.simulateTransaction({ transaction: tx, include: { effects: true } });
    if (sim.$kind !== "Transaction") {
      throw new Error(sim.FailedTransaction?.effects?.status?.error || "Simulation failed");
    }

    const { data: signerRow, error: signerErr } = await db
      .from("users")
      .select("wallet_address, encrypted_private_key")
      .eq("suzhi_id", adminSuzhiId)
      .single();
    if (signerErr || !signerRow?.encrypted_private_key) {
      throw new Error("Authorized signer wallet not found");
    }

    let decrypted = null;
    let keypair = null;
    try {
      decrypted = options.decrypt ? options.decrypt(signerRow.encrypted_private_key) : cryptoUtils.decrypt(signerRow.encrypted_private_key);
      keypair = options.keypair || Ed25519Keypair.fromSecretKey(decrypted);
    } finally {
      decrypted = null;
    }

    if (keypair.getPublicKey().toSuiAddress() !== developerWallet) {
      throw new Error("Derived signer address does not match developer wallet");
    }

    let digest;
    try {
      const execRes = await client.signAndExecuteTransaction({
        signer: keypair,
        transaction: tx,
        include: { effects: true },
      });
      if (execRes.$kind !== "Transaction" || !execRes.Transaction?.digest) {
        throw new Error(execRes.FailedTransaction?.effects?.status?.error || "Mint execution failed");
      }

      digest = execRes.Transaction.digest;
      await client.waitForTransaction({ digest });
      const confirmed = await client.getTransaction({ digest, include: { effects: true } });
      if (
        confirmed.$kind !== "Transaction" ||
        confirmed.Transaction?.effects?.status?.success !== true
      ) {
        throw new Error(`Mint transaction ${digest} did not confirm on-chain`);
      }
    } catch (chainErr) {
      await this.updateOperation(
        op?.id,
        { status: "failed", digest: digest || null, error_details: chainErr.message },
        db,
      );
      throw chainErr;
    }

    let reconciliationWarning = null;
    const { error: insertErr } = await db.from("transactions").insert([
      {
        digest,
        sender_wallet: developerWallet,
        receiver_wallet: recipientAddress,
        sender_id: adminSuzhiId,
        amount: Number(amountBaseUnits),
        coin_type: coinType,
        status: "SUCCESS",
        confirmed_at: new Date().toISOString(),
      },
    ]);
    if (insertErr) {
      reconciliationWarning = "On-chain mint succeeded, but database record insert failed";
      await this.updateOperation(
        op?.id,
        { status: "reconciliation_required", digest, error_details: insertErr.message },
        db,
      );
    } else {
      await this.updateOperation(op?.id, { status: "confirmed", digest }, db);
    }

    return {
      digest,
      status: "SUCCESS",
      recipientAddress,
      amount: String(amount),
      category,
      reason,
      referenceId,
      reconciliationWarning,
    };
  }

  async transferTokens(
    { adminSuzhiId, recipient, amount, category, reason, referenceId, idempotencyKey },
    options = {},
  ) {
    const db = options.db || supabase;
    const recipientAddress = await this.resolveRecipientAddress(recipient, db);
    const fingerprint = this.computeFingerprint({
      operationType: "transfer",
      recipient: recipientAddress,
      amount: String(amount),
      category,
      reason,
      referenceId,
    });

    const op = await this.acquireOperation(
      {
        idempotencyKey,
        operationType: "transfer",
        fingerprint,
        initiatedBy: adminSuzhiId,
        recipient: recipientAddress,
        amount,
      },
      db,
    );

    const transferFn = options.transferFn || ((...args) => walletService.transfer(...args));
    try {
      const res = await transferFn(adminSuzhiId, recipientAddress, amount);
      await this.updateOperation(op?.id, { status: "confirmed", digest: res.digest }, db);
      return {
        ...res,
        status: "SUCCESS",
        category,
        reason,
        referenceId,
      };
    } catch (err) {
      await this.updateOperation(op?.id, { status: "failed", error_details: err.message }, db);
      throw err;
    }
  }

  async importDistributionCsv({ adminSuzhiId, rows }, options = {}) {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error("CSV must contain at least one allocation row");
    }
    if (rows.length > 25) {
      throw new Error("Batch size exceeds maximum limit of 25 recipients");
    }

    const db = options.db || supabase;
    const seenRefs = new Set();
    const validationErrors = [];
    const suzhiIds = [...new Set(rows.map((r) => String(r.suzhiId || "").trim()).filter(Boolean))];

    const { data: users, error: usersErr } = await db
      .from("users")
      .select("suzhi_id, name, wallet_address")
      .in("suzhi_id", suzhiIds);

    if (usersErr) {
      throw new Error(`Failed to resolve recipients: ${usersErr.message}`);
    }

    const userMap = new Map((users || []).map((u) => [u.suzhi_id, u]));
    let totalBaseUnits = 0n;
    const preparedItems = [];

    rows.forEach((row, idx) => {
      const rowNum = idx + 1;
      const suzhiId = String(row.suzhiId || "").trim();
      const referenceId = String(row.referenceId || "").trim();
      const amountStr = String(row.amount || "").trim();

      if (!referenceId) {
        validationErrors.push(`Row ${rowNum}: Missing referenceId`);
        return;
      }
      if (seenRefs.has(referenceId)) {
        validationErrors.push(`Row ${rowNum}: Duplicate referenceId '${referenceId}'`);
        return;
      }
      seenRefs.add(referenceId);

      let baseUnits;
      try {
        baseUnits = walletService.parseAmountToBaseUnits(amountStr);
      } catch (e) {
        validationErrors.push(`Row ${rowNum}: ${e.message}`);
        return;
      }

      const user = userMap.get(suzhiId);
      if (!user || !user.wallet_address) {
        validationErrors.push(`Row ${rowNum}: Unknown or un-walletized Suzhi ID '${suzhiId}'`);
        return;
      }

      totalBaseUnits += baseUnits;
      preparedItems.push({
        suzhi_id: suzhiId,
        member_name: row.memberName || user.name || "",
        wallet_address: user.wallet_address,
        amount: amountStr,
        category: row.category || "Member Allocation",
        reason: row.reason || "",
        reference_id: referenceId,
        status: "pending",
      });
    });

    if (validationErrors.length > 0) {
      const err = new Error(`CSV validation failed: ${validationErrors.join("; ")}`);
      err.validationErrors = validationErrors;
      throw err;
    }

    const totalAmountFormatted = formatBaseUnits(totalBaseUnits);
    const { data: batch, error: batchErr } = await db
      .from("economy_distribution_batches")
      .insert([
        {
          created_by: adminSuzhiId,
          status: "Ready",
          total_recipients: preparedItems.length,
          total_amount: totalAmountFormatted,
        },
      ])
      .select()
      .single();

    if (batchErr || !batch) {
      throw new Error(`Failed to create batch: ${batchErr?.message || "Unknown"}`);
    }

    const itemsToInsert = preparedItems.map((it) => ({ ...it, batch_id: batch.id }));
    const { data: items, error: itemsErr } = await db
      .from("economy_distribution_items")
      .insert(itemsToInsert)
      .select();

    if (itemsErr) {
      throw new Error(`Failed to save batch items: ${itemsErr.message}`);
    }

    return { batch, items: items || itemsToInsert };
  }

  async executeDistributionBatch({ adminSuzhiId, batchId }, options = {}) {
    const db = options.db || supabase;
    const { data: claimed, error: claimErr } = await db
      .from("economy_distribution_batches")
      .update({ status: "Processing", updated_at: new Date().toISOString() })
      .eq("id", batchId)
      .in("status", ["Ready", "Partially Completed", "Failed"])
      .select()
      .maybeSingle();

    if (claimErr) {
      throw new Error(`Failed to claim distribution batch: ${claimErr.message}`);
    }
    if (!claimed) {
      const conflictErr = new Error(
        "Batch cannot be claimed: it is already Processing, Completed, or not found",
      );
      conflictErr.statusCode = 409;
      throw conflictErr;
    }

    const { data: items } = await db
      .from("economy_distribution_items")
      .select("*")
      .eq("batch_id", batchId);

    let confirmedCount = 0;
    let failedCount = 0;

    for (const item of items || []) {
      if (item.status === "confirmed") {
        confirmedCount++;
        continue;
      }
      try {
        const res = await this.transferTokens(
          {
            adminSuzhiId,
            recipient: item.wallet_address,
            amount: item.amount,
            category: item.category,
            reason: item.reason,
            referenceId: item.reference_id,
            idempotencyKey: `dist-${item.id}`,
          },
          options,
        );
        await db
          .from("economy_distribution_items")
          .update({ status: "confirmed", digest: res.digest, updated_at: new Date().toISOString() })
          .eq("id", item.id);
        confirmedCount++;
      } catch (err) {
        await db
          .from("economy_distribution_items")
          .update({
            status: "failed",
            error_details: err.message,
            updated_at: new Date().toISOString(),
          })
          .eq("id", item.id);
        failedCount++;
      }
    }

    const finalStatus =
      failedCount === 0 ? "Completed" : confirmedCount > 0 ? "Partially Completed" : "Failed";

    await db
      .from("economy_distribution_batches")
      .update({ status: finalStatus, updated_at: new Date().toISOString() })
      .eq("id", batchId);

    return { batchId, status: finalStatus, confirmedCount, failedCount };
  }

  async getDistributionBatch(batchId, options = {}) {
    const db = options.db || supabase;
    const { data: batch, error } = await db
      .from("economy_distribution_batches")
      .select("*")
      .eq("id", batchId)
      .single();
    if (error || !batch) {
      throw new Error("Distribution batch not found");
    }
    const { data: items } = await db
      .from("economy_distribution_items")
      .select("*")
      .eq("batch_id", batchId);
    return { batch, items: items || [] };
  }

  async getMerchants({ search = "" } = {}, options = {}) {
    const network = process.env.SUI_NETWORK || "testnet";
    const baseUrl = process.env.SUI_RPC_URL || "https://fullnode.testnet.sui.io:443";
    const merchantRegistryId = process.env.MERCHANT_REGISTRY_ID || null;
    const client = options.client || new SuiGrpcClient({ network, baseUrl });
    const db = options.db || supabase;

    let registryConnected = false;
    let merchantCount = null;
    let registryError = null;

    try {
      if (merchantRegistryId) {
        const res = await client.getObject({ objectId: merchantRegistryId, include: { json: true } });
        registryConnected = true;
        const rawCount = res?.object?.json?.merchant_count;
        if (rawCount !== undefined) merchantCount = Number(rawCount);
      }
    } catch (err) {
      registryError = err && err.message ? err.message : "MerchantRegistry RPC unavailable";
    }

    let merchants = [];
    try {
      let q = db.from("merchants").select("*").limit(50);
      const s = String(search || "").trim();
      if (s) {
        q = q.or(`name.ilike.%${s}%,owner_address.ilike.%${s}%`);
      }
      const { data } = await q;
      merchants = data || [];
    } catch {
      merchants = [];
    }

    return {
      registryId: merchantRegistryId,
      registryConnected,
      registryError,
      merchantCount,
      merchants,
    };
  }

  async getTreasury(options = {}) {
    const overview = await this.getOverview(options);
    const db = options.db || supabase;

    let lowGasWarning = false;
    if (overview.blockchain.operationalSuiGasBalance !== null) {
      const [whole] = String(overview.blockchain.operationalSuiGasBalance).split(".");
      const suiNum = Number(overview.blockchain.operationalSuiGasBalance);
      lowGasWarning = Number.isFinite(suiNum) && suiNum < 0.2;
      void whole;
    }

    const [{ data: recentOperations }, { data: recentBatches }] = await Promise.all([
      db
        .from("economy_operations")
        .select("id, operation_type, recipient, amount, status, digest, created_at")
        .order("created_at", { ascending: false })
        .limit(10),
      db
        .from("economy_distribution_batches")
        .select("id, status, total_recipients, total_amount, created_at")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

    return {
      ...overview,
      lowGasWarning,
      recentOperations: recentOperations || [],
      recentBatches: recentBatches || [],
    };
  }

  async getReports({ fromDate = "", toDate = "" } = {}, options = {}) {
    const overview = await this.getOverview(options);
    const db = options.db || supabase;

    let txQuery = db
      .from("transactions")
      .select("id, digest, amount, status, confirmed_at, created_at");
    if (fromDate) txQuery = txQuery.gte("created_at", fromDate);
    if (toDate) txQuery = txQuery.lte("created_at", toDate);

    let batchQuery = db
      .from("economy_distribution_batches")
      .select("id, status, total_recipients, total_amount, created_at");
    if (fromDate) batchQuery = batchQuery.gte("created_at", fromDate);
    if (toDate) batchQuery = batchQuery.lte("created_at", toDate);

    const [{ data: txs }, { data: batches }] = await Promise.all([txQuery, batchQuery]);
    const txList = txs || [];
    const batchList = batches || [];

    return {
      totalSupply: overview.blockchain.totalSupply,
      blockchainConnected: overview.blockchain.connected,
      transactions: {
        total: txList.length,
        confirmedOnChain: txList.filter((t) => Boolean(t.confirmed_at || t.status === "SUCCESS")).length,
        failedOrPending: txList.filter((t) => t.status !== "SUCCESS").length,
      },
      batches: {
        total: batchList.length,
        completed: batchList.filter((b) => b.status === "Completed").length,
        partiallyCompleted: batchList.filter((b) => b.status === "Partially Completed").length,
        failed: batchList.filter((b) => b.status === "Failed").length,
      },
    };
  }
}

module.exports = new EconomyService();
