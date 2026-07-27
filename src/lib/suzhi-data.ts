
export type TxDirection = "in" | "out";

export interface Transaction {
  id: string;
  name?: string;
  suzhi_id?: string;
  amount: number;
  direction?: TxDirection;
  created_at?: string;
  status: string;
}

export function formatSzt(value: number) {
  return (value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
