# New Developer-Controlled SUZHI Testnet Deployment Guide

> [!IMPORTANT]
> Publishing `contracts/suzhi_coin` creates a **new, separate Testnet coin type** (`<NEW_PACKAGE_ID>::suzhi::SUZHI`), distinct from the original `0x2009f1becc4db34fd85ab6623fb0c4ff063a5e0ae99a188324397a09d391c94a::suzhi::SUZHI`.

---

## 1. Security Review Summary
- **`TreasuryCap<SUZHI>` Protection:** `treasury::Treasury` wraps `TreasuryCap<SUZHI>` inside a `Shared` object; no public or entry function can extract or transfer `cap`.
- **Capability Separation:**
  - `OwnerCap` (held by publisher `0xda6972d...`) controls `admin::create_admin`, `admin::revoke_admin`, and `treasury::create_and_share_treasury`.
  - `AdminCap` controls `treasury::mint`, `treasury::pause_minting`, `treasury::resume_minting`, `merchant::register_merchant`, and `merchant::update_status`.
  - `UpgradeCap` is transferred to the publisher (`0xda6972d...`) on `sui client publish`.
- **Pause Guard:** `treasury::mint` asserts `!treasury.minting_paused`.

---

## 2. Object IDs to Capture After Publishing
1. **New Package ID** (`SUZHI_PACKAGE_ID`)
2. **New Coin Type** (`SUZHI_COIN_TYPE` = `<NEW_PACKAGE_ID>::suzhi::SUZHI`)
3. **`OwnerCap` Object ID** (owned by publisher)
4. **`TreasuryCap<SUZHI>` Object ID** (pass into `treasury::create_and_share_treasury`)
5. **Shared `Treasury` Object ID** (`TREASURY_OBJECT_ID`, created by `create_and_share_treasury`)
6. **Shared `MerchantRegistry` Object ID** (`MERCHANT_REGISTRY_ID`)
7. **`UpgradeCap` Object ID** (owned by publisher)

---

## 3. Deployment Checklist
- [ ] Run `sui move test` locally (requires Sui CLI).
- [ ] Publish `contracts/suzhi_coin` from `0xda6972d859ef62ba710af12122764ab4fc475add35fad6a84a03ab06c2b3c6eb`.
- [ ] Call `treasury::create_and_share_treasury(&OwnerCap, TreasuryCap<SUZHI>)`.
- [ ] Call `admin::create_admin(&OwnerCap, <admin_address>)` to issue an `AdminCap`.
- [ ] Update `SUZHI_PACKAGE_ID`, `SUZHI_COIN_TYPE`, `TREASURY_OBJECT_ID`, and `MERCHANT_REGISTRY_ID` in `backend/.env` and Northflank.
