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

-- Persistent idempotency and reconciliation table for Economy Admin operations
CREATE TABLE IF NOT EXISTS public.economy_operations (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  idempotency_key text NOT NULL,
  operation_type text NOT NULL CHECK (operation_type IN ('mint', 'transfer')),
  request_fingerprint text NOT NULL,
  initiated_by text NOT NULL,
  recipient text NOT NULL,
  amount text NOT NULL,
  status text NOT NULL CHECK (status IN ('initiated', 'processing', 'confirmed', 'failed', 'reconciliation_required')),
  digest text,
  error_details text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE (operation_type, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_economy_operations_status ON public.economy_operations(status);
CREATE INDEX IF NOT EXISTS idx_economy_operations_initiated_by ON public.economy_operations(initiated_by);

ALTER TABLE public.economy_operations ENABLE ROW LEVEL SECURITY;

-- Phase 4: Bulk Distribution Batches & Items
CREATE TABLE IF NOT EXISTS public.economy_distribution_batches (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  created_by text NOT NULL,
  status text NOT NULL CHECK (status IN ('Draft', 'Validating', 'Ready', 'Processing', 'Partially Completed', 'Completed', 'Failed')),
  total_recipients integer NOT NULL DEFAULT 0,
  total_amount text NOT NULL DEFAULT '0',
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.economy_distribution_items (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  batch_id uuid NOT NULL REFERENCES public.economy_distribution_batches(id) ON DELETE CASCADE,
  suzhi_id text NOT NULL,
  member_name text,
  wallet_address text,
  amount text NOT NULL,
  category text,
  reason text,
  reference_id text NOT NULL UNIQUE,
  status text NOT NULL CHECK (status IN ('pending', 'processing', 'confirmed', 'failed', 'reconciliation_required')),
  digest text,
  error_details text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.economy_distribution_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.economy_distribution_items ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_economy_dist_batches_status ON public.economy_distribution_batches(status);
CREATE INDEX IF NOT EXISTS idx_economy_dist_items_batch_id ON public.economy_distribution_items(batch_id);
CREATE INDEX IF NOT EXISTS idx_economy_dist_items_status ON public.economy_distribution_items(status);
