-- Run this in your Supabase SQL Editor

-- 1. Ensure private key and wallet creation tracking exist in users table
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS encrypted_private_key TEXT;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS wallet_created_at TIMESTAMPTZ DEFAULT now();

-- 2. Drop the old mocked transactions table
DROP TABLE IF EXISTS public.transactions CASCADE;

-- 3. Create the new unified, production-ready transactions table
CREATE TABLE public.transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    digest TEXT UNIQUE NOT NULL,

    sender_wallet TEXT NOT NULL,
    receiver_wallet TEXT NOT NULL,

    sender_id TEXT,
    receiver_id TEXT,

    amount NUMERIC NOT NULL,
    coin_type TEXT NOT NULL,

    status TEXT NOT NULL,

    receipt_id TEXT,
    intent_id TEXT,
    qr_type TEXT,

    created_at TIMESTAMPTZ DEFAULT now(),
    confirmed_at TIMESTAMPTZ
);

-- 4. Create indexes for high-performance querying
CREATE INDEX idx_transactions_sender_wallet ON public.transactions(sender_wallet);
CREATE INDEX idx_transactions_receiver_wallet ON public.transactions(receiver_wallet);
CREATE INDEX idx_transactions_sender_id ON public.transactions(sender_id);
CREATE INDEX idx_transactions_receiver_id ON public.transactions(receiver_id);
CREATE INDEX idx_transactions_digest ON public.transactions(digest);
