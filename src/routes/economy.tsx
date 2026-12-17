import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchApi } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import {
  LayoutDashboard,
  Coins,
  Send,
  FileSpreadsheet,
  Wallet,
  Store,
  Landmark,
  BookOpen,
  BarChart3,
  Settings,
  RefreshCw,
  AlertTriangle,
  Search,
  Download,
  Menu,
  X,
} from "lucide-react";

export const Route = createFileRoute("/economy")({
  component: EconomyDashboardPage,
});

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "mint", label: "Token Minting", icon: Coins },
  { id: "allocation", label: "Token Allocation", icon: Send },
  { id: "bulk", label: "Bulk Distribution", icon: FileSpreadsheet },
  { id: "wallets", label: "Wallet Management", icon: Wallet },
  { id: "merchants", label: "Merchant Management", icon: Store },
  { id: "treasury", label: "Treasury", icon: Landmark },
  { id: "ledger", label: "Transaction Ledger", icon: BookOpen },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "governance", label: "Governance & Settings", icon: Settings },
];

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-indigo-500/20 bg-indigo-950/60 p-4">
      <p className="text-xs uppercase tracking-wider text-indigo-300/80">{label}</p>
      <p className="mt-2 break-words font-display text-xl font-semibold text-white sm:text-2xl">
        {value}
      </p>
      {sub && <p className="mt-1 break-all text-xs text-indigo-300/70">{sub}</p>}
    </div>
  );
}

function exportTransactionsCsv(rows: any[]) {
  const headers = ["Digest", "Sender", "Receiver", "Amount", "Status", "Confirmed On-Chain", "Created At"];
  const escape = (v: unknown) => {
    let str = String(v ?? "");
    if (/^[=+\-@]/.test(str.trimStart())) {
      str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
  };
  const lines = [
    headers.join(","),
    ...rows.map((tx) =>
      [
        tx.digest,
        tx.sender_id || tx.sender_wallet,
        tx.receiver_id || tx.receiver_wallet,
        tx.amount,
        tx.status,
        tx.confirmedOnChain ? "YES" : "NO",
        tx.created_at,
      ]
        .map(escape)
        .join(","),
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `suzhi-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function EconomyDashboardPage() {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Wallet Management state
  const [walletSearch, setWalletSearch] = useState("");
  const [walletPage, setWalletPage] = useState(1);

  // Transaction Ledger state
  const [txMember, setTxMember] = useState("");
  const [txStatus, setTxStatus] = useState("");
  const [txPage, setTxPage] = useState(1);

  // Mint & Transfer state
  const [mintForm, setMintForm] = useState({
    recipient: "",
    amount: "",
    category: "Foundation Allocation",
    reason: "",
    referenceId: "",
  });
  const [mintConfirmOpen, setMintConfirmOpen] = useState(false);
  const [mintStatus, setMintStatus] = useState<{ loading: boolean; error?: string; digest?: string }>({
    loading: false,
  });

  const [transferForm, setTransferForm] = useState({
    recipient: "",
    amount: "",
    category: "Member Allocation",
    reason: "",
    referenceId: "",
  });
  const [transferConfirmOpen, setTransferConfirmOpen] = useState(false);
  const [transferStatus, setTransferStatus] = useState<{
    loading: boolean;
    error?: string;
    digest?: string;
  }>({ loading: false });

  // Bulk Distribution state
  const [csvText, setCsvText] = useState(
    "Suzhi ID,Member Name,Amount,Category,Reference\n",
  );
  const [batchData, setBatchData] = useState<any>(null);
  const [bulkStatus, setBulkStatus] = useState<{ loading: boolean; error?: string }>({
    loading: false,
  });

  const overviewQuery = useQuery({
    queryKey: ["economy-overview"],
    queryFn: () => fetchApi("/economy/overview"),
    enabled: !!token && activeTab === "overview",
    refetchOnMount: "always",
  });

  const walletsQuery = useQuery({
    queryKey: ["economy-wallets", walletPage, walletSearch],
    queryFn: () =>
      fetchApi(
        `/economy/wallets?page=${walletPage}&limit=20&search=${encodeURIComponent(walletSearch)}`,
      ),
    enabled: !!token && activeTab === "wallets",
    refetchOnMount: "always",
  });

  const txQuery = useQuery({
    queryKey: ["economy-transactions", txPage, txMember, txStatus],
    queryFn: () =>
      fetchApi(
        `/economy/transactions?page=${txPage}&limit=20&member=${encodeURIComponent(txMember)}&status=${encodeURIComponent(txStatus)}`,
      ),
    enabled: !!token && activeTab === "ledger",
    refetchOnMount: "always",
  });

  const merchantsQuery = useQuery({
    queryKey: ["economy-merchants"],
    queryFn: () => fetchApi("/economy/merchants"),
    enabled: !!token && activeTab === "merchants",
    refetchOnMount: "always",
  });

  const treasuryQuery = useQuery({
    queryKey: ["economy-treasury"],
    queryFn: () => fetchApi("/economy/treasury"),
    enabled: !!token && activeTab === "treasury",
    refetchOnMount: "always",
  });

  const reportsQuery = useQuery({
    queryKey: ["economy-reports"],
    queryFn: () => fetchApi("/economy/reports"),
    enabled: !!token && activeTab === "reports",
    refetchOnMount: "always",
  });

  const overview = overviewQuery.data?.data;
  const bc = overview?.blockchain;
  const db = overview?.database;

  const handleRefresh = () => {
    if (activeTab === "overview") overviewQuery.refetch();
    if (activeTab === "wallets") walletsQuery.refetch();
    if (activeTab === "ledger") txQuery.refetch();
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-950 text-slate-100 md:flex">
      {/* Mobile Header + Hamburger */}
      <div className="flex items-center justify-between border-b border-indigo-500/20 bg-indigo-950/60 px-4 py-3 md:hidden">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-indigo-400">
            Suzhi Foundation
          </p>
          <h1 className="font-display text-base font-bold text-white">SUZHI Economy</h1>
        </div>
        <button
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Toggle navigation"
          className="rounded-xl border border-indigo-500/30 bg-indigo-900/40 p-2 text-indigo-100"
        >
          {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-indigo-500/20 bg-indigo-950/95 p-3 md:hidden">
          <nav className="grid grid-cols-1 gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const selected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                    selected
                      ? "bg-indigo-600 text-white"
                      : "text-indigo-200/80 hover:bg-indigo-900/40 hover:text-white"
                  }`}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* Desktop / Tablet Sidebar */}
      <aside className="hidden border-r border-indigo-500/20 bg-indigo-950/40 p-4 md:block md:w-64 md:shrink-0">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
            Suzhi Foundation
          </p>
          <h1 className="font-display text-lg font-bold text-white">SUZHI Economy</h1>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const selected = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                  selected
                    ? "bg-indigo-600 text-white"
                    : "text-indigo-200/70 hover:bg-indigo-900/40 hover:text-white"
                }`}
              >
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6 md:p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </h2>
            <p className="text-xs text-indigo-300/80">
              Network: {overview?.network ?? "testnet"}
            </p>
          </div>
          <button
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-900/40 px-3 py-2 text-xs font-medium text-indigo-100 hover:bg-indigo-800/50"
          >
            <RefreshCw className="size-3.5" />
            Refresh
          </button>
        </div>

        {activeTab === "overview" && (
          <>
            {overviewQuery.isLoading ? (
              <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-6 text-sm text-indigo-200">
                Loading live Sui Testnet economy metrics...
              </div>
            ) : overviewQuery.isError ? (
              <div className="flex items-center gap-3 rounded-2xl border border-red-500/30 bg-red-950/30 p-5 text-sm text-red-200">
                <AlertTriangle className="size-5 shrink-0 text-red-400" />
                <span>{(overviewQuery.error as Error)?.message || "Failed to load overview."}</span>
              </div>
            ) : (
              <div className="space-y-6">
                {!bc?.connected && (
                  <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-950/30 p-4 text-xs text-amber-200">
                    <AlertTriangle className="size-4 shrink-0 text-amber-400" />
                    <span>Blockchain RPC unavailable: {bc?.error || "Unknown error"}</span>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <StatCard
                    label="Total SUZHI Supply"
                    value={bc?.totalSupply !== null ? `${bc?.totalSupply} SUZHI` : "Unavailable"}
                    sub="Circulating supply not assumed"
                  />
                  <StatCard
                    label="Treasury SUZHI Balance"
                    value={`${bc?.treasurySuzhiBalance ?? "0"} SUZHI`}
                    sub={bc?.mintingPaused ? "Minting Paused" : "Minting Active"}
                  />
                  <StatCard
                    label="Operational Wallet SUZHI"
                    value={
                      bc?.operationalSuzhiBalance !== null
                        ? `${bc?.operationalSuzhiBalance} SUZHI`
                        : "Unavailable"
                    }
                    sub={bc?.operationalWallet}
                  />
                  <StatCard
                    label="Operational Wallet SUI Gas"
                    value={
                      bc?.operationalSuiGasBalance !== null
                        ? `${bc?.operationalSuiGasBalance} SUI`
                        : "Unavailable"
                    }
                  />
                  <StatCard label="Registered Wallets" value={String(db?.registeredWallets ?? 0)} />
                  <StatCard
                    label="Registered Merchants"
                    value={
                      bc?.registeredMerchants !== null
                        ? String(bc?.registeredMerchants)
                        : "Unavailable"
                    }
                  />
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === "wallets" && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-xl border border-indigo-500/20 bg-indigo-950/40 px-3 py-2">
              <Search className="size-4 text-indigo-400" />
              <input
                value={walletSearch}
                onChange={(e) => {
                  setWalletSearch(e.target.value);
                  setWalletPage(1);
                }}
                placeholder="Search by Suzhi ID, name, or 0x wallet address..."
                className="w-full bg-transparent text-sm text-white placeholder:text-indigo-300/50 focus:outline-none"
              />
            </div>

            {walletsQuery.isLoading ? (
              <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-6 text-sm text-indigo-200">
                Loading wallets and live Testnet balances...
              </div>
            ) : walletsQuery.isError ? (
              <div className="rounded-2xl border border-red-500/30 bg-red-950/30 p-5 text-sm text-red-200">
                {(walletsQuery.error as Error)?.message || "Failed to load wallets."}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-4">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-indigo-500/20 text-indigo-300">
                    <tr>
                      <th className="py-2 pr-4">Suzhi ID</th>
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">Wallet Address</th>
                      <th className="py-2 pr-4">SUZHI Balance</th>
                      <th className="py-2">SUI Gas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-indigo-500/10">
                    {(walletsQuery.data?.data?.wallets || []).map((w: any) => (
                      <tr key={w.suzhiId}>
                        <td className="py-2.5 pr-4 font-medium text-white">{w.suzhiId}</td>
                        <td className="py-2.5 pr-4">{w.name}</td>
                        <td className="py-2.5 pr-4 font-mono">{w.walletAddress}</td>
                        <td className="py-2.5 pr-4">
                          {w.suzhiBalance !== null ? `${w.suzhiBalance} SUZHI` : "Unavailable"}
                        </td>
                        <td className="py-2.5">
                          {w.suiBalance !== null ? `${w.suiBalance} SUI` : "Unavailable"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "ledger" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <input
                value={txMember}
                onChange={(e) => {
                  setTxMember(e.target.value);
                  setTxPage(1);
                }}
                placeholder="Filter by Suzhi ID or address..."
                className="rounded-xl border border-indigo-500/20 bg-indigo-950/40 px-3 py-2 text-xs text-white placeholder:text-indigo-300/50"
              />
              <select
                value={txStatus}
                onChange={(e) => {
                  setTxStatus(e.target.value);
                  setTxPage(1);
                }}
                className="rounded-xl border border-indigo-500/20 bg-indigo-950/40 px-3 py-2 text-xs text-white"
              >
                <option value="">All Statuses</option>
                <option value="SUCCESS">SUCCESS</option>
                <option value="PENDING">PENDING</option>
                <option value="FAILED">FAILED</option>
              </select>
              <button
                onClick={() => exportTransactionsCsv(txQuery.data?.data?.transactions || [])}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <Download className="size-3.5" />
                Export CSV
              </button>
            </div>

            {txQuery.isLoading ? (
              <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-6 text-sm text-indigo-200">
                Loading transaction ledger...
              </div>
            ) : txQuery.isError ? (
              <div className="rounded-2xl border border-red-500/30 bg-red-950/30 p-5 text-sm text-red-200">
                {(txQuery.error as Error)?.message || "Failed to load transactions."}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-4">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-indigo-500/20 text-indigo-300">
                    <tr>
                      <th className="py-2 pr-4">Digest</th>
                      <th className="py-2 pr-4">Sender</th>
                      <th className="py-2 pr-4">Receiver</th>
                      <th className="py-2 pr-4">Amount</th>
                      <th className="py-2 pr-4">On-Chain</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-indigo-500/10">
                    {(txQuery.data?.data?.transactions || []).map((tx: any) => (
                      <tr key={tx.id}>
                        <td className="py-2.5 pr-4 font-mono">{tx.digest?.slice(0, 14)}...</td>
                        <td className="py-2.5 pr-4">{tx.sender_id || tx.sender_wallet?.slice(0, 10)}</td>
                        <td className="py-2.5 pr-4">
                          {tx.receiver_id || tx.receiver_wallet?.slice(0, 10)}
                        </td>
                        <td className="py-2.5 pr-4">{tx.amount}</td>
                        <td className="py-2.5 pr-4">
                          {tx.confirmedOnChain ? "Confirmed" : "Unconfirmed"}
                        </td>
                        <td className="py-2.5">{tx.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "mint" && (
          <div className="max-w-xl space-y-4 rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-6">
            <h3 className="font-display text-lg font-semibold text-white">Manual Token Minting</h3>
            <input
              value={mintForm.recipient}
              onChange={(e) => setMintForm({ ...mintForm, recipient: e.target.value })}
              placeholder="Recipient Suzhi ID or 0x wallet address"
              className="w-full rounded-xl border border-indigo-500/20 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              value={mintForm.amount}
              onChange={(e) => setMintForm({ ...mintForm, amount: e.target.value })}
              placeholder="Amount (SUZHI, max 9 decimals)"
              className="w-full rounded-xl border border-indigo-500/20 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <select
              value={mintForm.category}
              onChange={(e) => setMintForm({ ...mintForm, category: e.target.value })}
              className="w-full rounded-xl border border-indigo-500/20 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option>Foundation Allocation</option>
              <option>Member Allocation</option>
              <option>Merchant Allocation</option>
              <option>Project Allocation</option>
              <option>Other</option>
            </select>
            <input
              value={mintForm.reason}
              onChange={(e) => setMintForm({ ...mintForm, reason: e.target.value })}
              placeholder="Reason / description"
              className="w-full rounded-xl border border-indigo-500/20 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              value={mintForm.referenceId}
              onChange={(e) => setMintForm({ ...mintForm, referenceId: e.target.value })}
              placeholder="Reference ID"
              className="w-full rounded-xl border border-indigo-500/20 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            {mintStatus.error && <p className="text-xs text-red-400">{mintStatus.error}</p>}
            {mintStatus.digest && (
              <p className="text-xs text-emerald-400">Confirmed Digest: {mintStatus.digest}</p>
            )}
            {!mintConfirmOpen ? (
              <button
                onClick={() => setMintConfirmOpen(true)}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
              >
                Review Mint
              </button>
            ) : (
              <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 text-xs">
                <p>
                  Confirm minting <strong>{mintForm.amount} SUZHI</strong> to{" "}
                  <strong>{mintForm.recipient}</strong>?
                </p>
                <div className="flex gap-2">
                  <button
                    disabled={mintStatus.loading}
                    onClick={async () => {
                      setMintStatus({ loading: true });
                      try {
                        const res = await fetchApi("/economy/mint", {
                          method: "POST",
                          body: JSON.stringify({
                            ...mintForm,
                            idempotencyKey: crypto.randomUUID(),
                          }),
                        });
                        setMintStatus({ loading: false, digest: res?.data?.digest });
                        setMintConfirmOpen(false);
                      } catch (err: any) {
                        setMintStatus({ loading: false, error: err?.message || "Mint failed" });
                      }
                    }}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 font-medium text-white"
                  >
                    {mintStatus.loading ? "Executing..." : "Confirm Mint"}
                  </button>
                  <button
                    onClick={() => setMintConfirmOpen(false)}
                    className="rounded-lg border border-indigo-500/30 px-3 py-1.5 text-indigo-200"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "allocation" && (
          <div className="max-w-xl space-y-4 rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-6">
            <h3 className="font-display text-lg font-semibold text-white">Send SUZHI</h3>
            <input
              value={transferForm.recipient}
              onChange={(e) => setTransferForm({ ...transferForm, recipient: e.target.value })}
              placeholder="Recipient Suzhi ID or 0x wallet address"
              className="w-full rounded-xl border border-indigo-500/20 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              value={transferForm.amount}
              onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
              placeholder="Amount (SUZHI, max 9 decimals)"
              className="w-full rounded-xl border border-indigo-500/20 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <select
              value={transferForm.category}
              onChange={(e) => setTransferForm({ ...transferForm, category: e.target.value })}
              className="w-full rounded-xl border border-indigo-500/20 bg-slate-950 px-3 py-2 text-sm text-white"
            >
              <option>Member Allocation</option>
              <option>Foundation Allocation</option>
              <option>Merchant Allocation</option>
              <option>Project Allocation</option>
              <option>Other</option>
            </select>
            <input
              value={transferForm.reason}
              onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })}
              placeholder="Transfer reason"
              className="w-full rounded-xl border border-indigo-500/20 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              value={transferForm.referenceId}
              onChange={(e) => setTransferForm({ ...transferForm, referenceId: e.target.value })}
              placeholder="Reference ID"
              className="w-full rounded-xl border border-indigo-500/20 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            {transferStatus.error && <p className="text-xs text-red-400">{transferStatus.error}</p>}
            {transferStatus.digest && (
              <p className="text-xs text-emerald-400">Confirmed Digest: {transferStatus.digest}</p>
            )}
            {!transferConfirmOpen ? (
              <button
                onClick={() => setTransferConfirmOpen(true)}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
              >
                Review Transfer
              </button>
            ) : (
              <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 text-xs">
                <p>
                  Confirm sending <strong>{transferForm.amount} SUZHI</strong> to{" "}
                  <strong>{transferForm.recipient}</strong>?
                </p>
                <div className="flex gap-2">
                  <button
                    disabled={transferStatus.loading}
                    onClick={async () => {
                      setTransferStatus({ loading: true });
                      try {
                        const res = await fetchApi("/economy/transfer", {
                          method: "POST",
                          body: JSON.stringify({
                            ...transferForm,
                            idempotencyKey: crypto.randomUUID(),
                          }),
                        });
                        setTransferStatus({ loading: false, digest: res?.data?.digest });
                        setTransferConfirmOpen(false);
                      } catch (err: any) {
                        setTransferStatus({
                          loading: false,
                          error: err?.message || "Transfer failed",
                        });
                      }
                    }}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 font-medium text-white"
                  >
                    {transferStatus.loading ? "Executing..." : "Confirm Transfer"}
                  </button>
                  <button
                    onClick={() => setTransferConfirmOpen(false)}
                    className="rounded-lg border border-indigo-500/30 px-3 py-1.5 text-indigo-200"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "bulk" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-6 space-y-3">
              <h3 className="font-display text-lg font-semibold text-white">
                CSV Bulk Allocation & Distribution
              </h3>
              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full rounded-xl border border-indigo-500/20 bg-slate-950 p-3 font-mono text-xs text-white"
              />
              {bulkStatus.error && <p className="text-xs text-red-400">{bulkStatus.error}</p>}
              <div className="flex gap-3">
                <button
                  disabled={bulkStatus.loading}
                  onClick={async () => {
                    setBulkStatus({ loading: true });
                    try {
                      const lines = csvText.trim().split(/\r?\n/).slice(1).filter(Boolean);
                      const rows = lines.map((l) => {
                        const [suzhiId, memberName, amount, category, referenceId] = l
                          .split(",")
                          .map((s) => s.trim());
                        return { suzhiId, memberName, amount, category, referenceId };
                      });
                      const res = await fetchApi("/economy/distributions/import", {
                        method: "POST",
                        body: JSON.stringify({ rows }),
                      });
                      setBatchData(res.data);
                      setBulkStatus({ loading: false });
                    } catch (err: any) {
                      setBulkStatus({ loading: false, error: err?.message || "Import failed" });
                    }
                  }}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  Validate & Create Batch
                </button>
                {batchData?.batch?.id && batchData?.batch?.status !== "Completed" && (
                  <button
                    disabled={bulkStatus.loading}
                    onClick={async () => {
                      setBulkStatus({ loading: true });
                      try {
                        await fetchApi(`/economy/distributions/${batchData.batch.id}/execute`, {
                          method: "POST",
                        });
                        const refreshed = await fetchApi(
                          `/economy/distributions/${batchData.batch.id}`,
                        );
                        setBatchData(refreshed.data);
                        setBulkStatus({ loading: false });
                      } catch (err: any) {
                        setBulkStatus({
                          loading: false,
                          error: err?.message || "Execution failed",
                        });
                      }
                    }}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500"
                  >
                    Confirm & Execute Batch
                  </button>
                )}
              </div>
            </div>

            {batchData?.batch && (
              <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-4 text-xs">
                <p className="mb-3 text-indigo-200">
                  Batch <strong>{batchData.batch.id}</strong> • Status:{" "}
                  <strong>{batchData.batch.status}</strong> • Recipients:{" "}
                  <strong>{batchData.batch.total_recipients}</strong> • Total:{" "}
                  <strong>{batchData.batch.total_amount} SUZHI</strong>
                </p>
                <table className="w-full text-left">
                  <thead className="border-b border-indigo-500/20 text-indigo-300">
                    <tr>
                      <th className="py-2 pr-3">Suzhi ID</th>
                      <th className="py-2 pr-3">Amount</th>
                      <th className="py-2 pr-3">Reference</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2">Digest</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-indigo-500/10">
                    {(batchData.items || []).map((it: any) => (
                      <tr key={it.id || it.reference_id}>
                        <td className="py-2 pr-3">{it.suzhi_id}</td>
                        <td className="py-2 pr-3">{it.amount}</td>
                        <td className="py-2 pr-3">{it.reference_id}</td>
                        <td className="py-2 pr-3">{it.status}</td>
                        <td className="py-2 font-mono">{it.digest ? `${it.digest.slice(0, 12)}...` : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "merchants" && (
          <div className="space-y-4">
            {merchantsQuery.isLoading ? (
              <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-6 text-sm text-indigo-200">
                Loading MerchantRegistry...
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <StatCard
                  label="MerchantRegistry Status"
                  value={merchantsQuery.data?.data?.registryConnected ? "Connected" : "Unavailable"}
                  sub={merchantsQuery.data?.data?.registryId}
                />
                <StatCard
                  label="Registered Merchants"
                  value={
                    merchantsQuery.data?.data?.merchantCount !== null
                      ? String(merchantsQuery.data?.data?.merchantCount)
                      : "Unavailable"
                  }
                />
              </div>
            )}
          </div>
        )}

        {activeTab === "treasury" && (
          <div className="space-y-4">
            {treasuryQuery.isLoading ? (
              <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-6 text-sm text-indigo-200">
                Loading Treasury status...
              </div>
            ) : (
              <>
                {treasuryQuery.data?.data?.lowGasWarning && (
                  <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-950/30 p-4 text-xs text-amber-200">
                    <AlertTriangle className="size-4 shrink-0 text-amber-400" />
                    <span>Low SUI gas warning: Operational wallet SUI is below 0.2 SUI.</span>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <StatCard
                    label="Total SUZHI Supply"
                    value={
                      treasuryQuery.data?.data?.blockchain?.totalSupply !== null
                        ? `${treasuryQuery.data?.data?.blockchain?.totalSupply} SUZHI`
                        : "Unavailable"
                    }
                  />
                  <StatCard
                    label="Operational SUI Gas"
                    value={
                      treasuryQuery.data?.data?.blockchain?.operationalSuiGasBalance !== null
                        ? `${treasuryQuery.data?.data?.blockchain?.operationalSuiGasBalance} SUI`
                        : "Unavailable"
                    }
                  />
                  <StatCard
                    label="Minting Status"
                    value={
                      treasuryQuery.data?.data?.blockchain?.mintingPaused ? "Paused" : "Active"
                    }
                  />
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === "reports" && (
          <div className="space-y-4">
            {reportsQuery.isLoading ? (
              <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-6 text-sm text-indigo-200">
                Generating economy reports...
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard
                  label="Total Supply"
                  value={
                    reportsQuery.data?.data?.totalSupply !== null
                      ? `${reportsQuery.data?.data?.totalSupply} SUZHI`
                      : "Unavailable"
                  }
                />
                <StatCard
                  label="Confirmed On-Chain Txs"
                  value={String(reportsQuery.data?.data?.transactions?.confirmedOnChain ?? 0)}
                />
                <StatCard
                  label="Completed Batches"
                  value={String(reportsQuery.data?.data?.batches?.completed ?? 0)}
                />
              </div>
            )}
          </div>
        )}

        {activeTab === "governance" && (
          <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/40 p-6 text-sm text-indigo-200">
            Super Admin governance is enforced via <code>ADMIN_SUZHI_IDS</code>. Multi-approver
            voting is reserved for a future release.
          </div>
        )}
      </main>
    </div>
  );
}
