-- Additive migration for Firebase Phone & Google Sign-In identity mapping
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS firebase_uid TEXT,
  ADD COLUMN IF NOT EXISTS google_uid TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_firebase_uid_unique
  ON public.users(firebase_uid)
  WHERE firebase_uid IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_uid_unique
  ON public.users(google_uid)
  WHERE google_uid IS NOT NULL;
