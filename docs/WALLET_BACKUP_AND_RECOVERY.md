# Suzhi Pay — Wallet Backup & Recovery Guide

This document defines the backup, restoration, and pre-deployment verification procedures for Suzhi Pay's custodial Sui wallets.

---

## 1. Required Supabase Tables & Wallet Columns

To restore custodial wallets, the following Supabase tables and columns are required:

- **`public.users`**
  - `suzhi_id` (unique user identifier)
  - `phone_number` (unique phone number)
  - `wallet_address` (public Sui `0x...` address)
  - `encrypted_private_key` (AES-256-GCM ciphertext in `iv:authTag:encrypted` hex format)
- **`public.user_settings`**
  - `suzhi_id` (foreign key referencing `public.users.suzhi_id`)
- **`public.transactions`**
  - `digest`, `sender_wallet`, `receiver_wallet`, `sender_id`, `receiver_id`, `amount`, `coin_type`, `status`, `created_at`

---

## 2. Secure Supabase Database Backup Procedure

1. **Automated Backups:** Enable Supabase Point-in-Time Recovery (PITR) or scheduled daily `pg_dump` backups.
2. **Encrypted Storage:** Encrypt exported SQL/dump files at rest (e.g., GPG or AES-256) and store them in an access-controlled bucket separate from the application repository.
3. **Separation of Concerns:** Never store `ENCRYPTION_KEY` in the same location as database backups.
4. **No Plaintext Keys:** Backups must only ever contain `encrypted_private_key` ciphertext—never decrypted private keys.

---

## 3. Secure Offline `ENCRYPTION_KEY` Storage

`backend/src/utils/crypto.js` requires `ENCRYPTION_KEY` to be a **64-character hexadecimal string** (32 bytes) or a **32-byte UTF-8 string**.

- Store `ENCRYPTION_KEY` in **at least two** independent, encrypted offline locations:
  1. A team/organization **password manager** (e.g., 1Password / Bitwarden) with 2FA enabled.
  2. An **offline encrypted backup** (e.g., encrypted USB drive or sealed physical copy in a secure location).
- **Never** commit `ENCRYPTION_KEY` to Git, `.env.example`, or logs.

---

## 4. Northflank Environment Restoration Procedure

1. Open the Northflank service **Environment** settings.
2. Restore the required runtime variables (values from your secure vault):
   - `ENCRYPTION_KEY` (exact 64-char hex key)
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `JWT_SECRET`
   - `JWT_REFRESH_SECRET`
   - `BLOCKCHAIN_PROVIDER` (`sui` for Testnet/Mainnet, `mock` for mock mode)
   - `SUI_NETWORK`, `SUZHI_PACKAGE_ID`, `SUZHI_COIN_TYPE`
3. Restart the service and verify health (`GET /`).

---

## 5. Recovery Procedure Using a Separate Staging Environment

1. Provision a **separate staging Supabase project** (never test recovery against production).
2. Restore the encrypted database backup into the staging database.
3. Configure staging `backend/.env` with staging Supabase credentials and the backed-up `ENCRYPTION_KEY`.
4. Run the read-only integrity verification script:
   ```bash
   cd backend
   node scripts/verify_wallet_integrity.js
   ```
5. Confirm `Environment key format: PASS` and all wallet records report `PASS`.

---

## 6. Emergency Recovery Steps if `ENCRYPTION_KEY` Is Lost

- **Immediate Action:** Stop any new migrations or key overwrites. Do **not** generate a new `ENCRYPTION_KEY` over existing records.
- **Key Search:** Check all offline backups, password manager history, and deployment environment snapshots (Northflank/Render).
- **If Permanently Lost:** Existing `encrypted_private_key` records in `public.users` **cannot** be decrypted. Affected users must be migrated to newly generated wallets (preserving old `wallet_address` records for audit/reference).

---

## 7. Key Rotation Requirements (Future Phase)

- Add a `key_version` column to `public.users` (default `1`).
- Update `backend/src/utils/crypto.js` to support multiple versioned keys (`ENCRYPTION_KEY_V1`, `ENCRYPTION_KEY_V2`, etc.).
- Re-encrypt rows in batches inside a database transaction, then retire old key versions only after 0 rows remain on the old version.

---

## 8. Pre-Deployment Checklist

- [ ] `ENCRYPTION_KEY` is present and valid (64-char hex or 32-byte UTF-8).
- [ ] `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are configured.
- [ ] `node backend/scripts/verify_wallet_integrity.js` exits with code `0` and all checks `PASS`.
- [ ] Latest Supabase backup is verified and stored off-site.
- [ ] `ENCRYPTION_KEY` is backed up offline in at least two secure locations.

---

## 9. Local Encrypted Wallet Backup & Verification

### Create an Encrypted Backup
```bash
cd backend
BACKUP_PASSWORD="<strong-separate-password>" node scripts/backup_wallets.js
```
- Exports `suzhi_id`, `wallet_address`, `encrypted_private_key`, and `encryption_version` from `public.users`.
- **Important:** Both `BACKUP_PASSWORD` (to decrypt the `.enc` backup file) and the original `ENCRYPTION_KEY` (to decrypt the inner `encrypted_private_key` records) are required for recovery.
- Encrypts the payload using `scrypt` (`N=16384, r=8, p=1`) + `AES-256-GCM` with a random 16-byte salt and 12-byte IV.
- Writes to `backend/backups/wallets-backup-<timestamp>.enc` (excluded from Git via `.gitignore`).

### Verify an Encrypted Backup
```bash
cd backend
BACKUP_PASSWORD="<strong-separate-password>" node scripts/verify_wallet_backup.js backups/wallets-backup-<timestamp>.enc
```
- Decrypts the backup file in memory, decrypts each `encrypted_private_key` using `ENCRYPTION_KEY`, and verifies that the derived Sui address matches `wallet_address`.
