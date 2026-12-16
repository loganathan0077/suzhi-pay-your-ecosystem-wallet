# Reconstructed SUZHI Testnet Package Reference

- **Package ID:** `0x2009f1becc4db34fd85ab6623fb0c4ff063a5e0ae99a188324397a09d391c94a`
- **Network:** Sui Testnet
- **Source:** Normalized Move module metadata queried from `https://graphql.testnet.sui.io/graphql`

> [!NOTE]
> Function signatures below are **confirmed from on-chain Move bytecode metadata**. Internal function bodies for modules not present in `contracts/suzhi_coin/sources/` (`admin`, `treasury`, `merchant`, `reward`, `events`, `identity`) are **not** included in the local repository.

---

## 1. `treasury` Module (On-Chain Confirmed Signatures)
- `public fun create_and_share_treasury(cap: TreasuryCap<SUZHI>, ctx: &mut TxContext)`
- `public fun mint(cap: &AdminCap, treasury: &mut Treasury, amount: u64, recipient: address, ctx: &mut TxContext)`
- `public fun pause_minting(cap: &AdminCap, treasury: &mut Treasury)`
- `public fun resume_minting(cap: &AdminCap, treasury: &mut Treasury)`
- `public fun burn(treasury: &mut Treasury, coin: Coin<SUZHI>, ctx: &TxContext)`

---

## 2. `admin` Module (On-Chain Confirmed Signatures)
- `fun init(ctx: &mut TxContext)` — creates `OwnerCap` and transfers to publisher (`0xf4a65be...`).
- `public fun create_admin(owner_cap: &OwnerCap, recipient: address, ctx: &mut TxContext)` — mints/transfers an `AdminCap` to `recipient`.

---

## 3. `merchant` & `reward` Modules (On-Chain Confirmed Signatures)
- `merchant::register_merchant(&AdminCap, &mut MerchantRegistry, address, String, String, String, String, String, &mut TxContext)`
- `merchant::update_status(&AdminCap, &mut Merchant, u8, &mut TxContext)`
- `merchant::create_payment_request(&Merchant, u64, String)`
- `reward::initialize_balance(address, &mut TxContext)`
- `reward::issue_reward(&AdminCap, &mut RewardBalance, u64, &mut TxContext)`
- `reward::redeem_reward(&mut RewardBalance, u64, &mut TxContext)`

---

## 4. `suzhi` Module (Verified Local Source vs. On-Chain)
- **On-chain:** Only `init(SUZHI, &mut TxContext)` is present; `mint` and `burn` were moved into `treasury`.
- **Local (`contracts/suzhi_coin/sources/suzhi.move`):** Contains `init`, `mint`, and `burn` directly on `TreasuryCap<SUZHI>`.
