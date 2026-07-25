export type TxDirection = "in" | "out";

export interface Transaction {
  id: string;
  name: string;
  suzhiId: string;
  category: string;
  amount: number;
  direction: TxDirection;
  time: string;
  status: "Confirmed" | "Pending";
  note?: string;
}

export const currentUser = {
  name: "Aarav Mehta",
  suzhiId: "SZ-10000042",
  handle: "aarav.suzhi",
  phone: "+91 98••• ••231",
  balance: 18420.75,
  rewards: 1240,
  memberSince: "Mar 2025",
};

export const contacts = [
  { name: "Suzhi Market", suzhiId: "SZ-20000117", initials: "SM" },
  { name: "Priya Nair", suzhiId: "SZ-10004821", initials: "PN" },
  { name: "Suzhi Transport", suzhiId: "SZ-20000034", initials: "ST" },
  { name: "Karthik R", suzhiId: "SZ-10009930", initials: "KR" },
  { name: "Suzhi Health", suzhiId: "SZ-20000901", initials: "SH" },
];

export const transactions: Transaction[] = [
  {
    id: "TX-9F12A7",
    name: "Suzhi Market",
    suzhiId: "SZ-20000117",
    category: "Grocery",
    amount: 640.5,
    direction: "out",
    time: "Today, 09:14",
    status: "Confirmed",
    note: "Weekly grocery",
  },
  {
    id: "TX-7C31B0",
    name: "Suzhi Enterprise",
    suzhiId: "SZ-20005000",
    category: "Salary",
    amount: 12000,
    direction: "in",
    time: "Today, 07:02",
    status: "Confirmed",
    note: "Monthly payout",
  },
  {
    id: "TX-4D88E2",
    name: "Suzhi Transport",
    suzhiId: "SZ-20000034",
    category: "Transport",
    amount: 85,
    direction: "out",
    time: "Yesterday, 18:41",
    status: "Confirmed",
  },
  {
    id: "TX-1A55C9",
    name: "Priya Nair",
    suzhiId: "SZ-10004821",
    category: "Transfer",
    amount: 1500,
    direction: "in",
    time: "Yesterday, 12:20",
    status: "Confirmed",
    note: "Split settlement",
  },
  {
    id: "TX-6B02F4",
    name: "Suzhi Restaurant",
    suzhiId: "SZ-20000450",
    category: "Dining",
    amount: 320,
    direction: "out",
    time: "24 Jul, 21:05",
    status: "Confirmed",
  },
  {
    id: "TX-2E77D5",
    name: "Suzhi Foundation",
    suzhiId: "SZ-20007777",
    category: "Donation",
    amount: 500,
    direction: "out",
    time: "23 Jul, 10:12",
    status: "Confirmed",
    note: "Community fund",
  },
  {
    id: "TX-8H41K1",
    name: "Suzhi Education",
    suzhiId: "SZ-20003100",
    category: "School fees",
    amount: 2400,
    direction: "out",
    time: "21 Jul, 16:30",
    status: "Confirmed",
  },
];

export const merchant = {
  name: "Suzhi Market · Anna Nagar",
  suzhiId: "SZ-20000117",
  todaySales: 48260,
  todayCount: 212,
  settlement: 46100,
  refunds: 1240,
  hourly: [
    { hour: "8a", value: 1800 },
    { hour: "10a", value: 5400 },
    { hour: "12p", value: 9200 },
    { hour: "2p", value: 6100 },
    { hour: "4p", value: 7400 },
    { hour: "6p", value: 11200 },
    { hour: "8p", value: 7160 },
  ],
  recent: [
    { id: "TX-51AA", name: "Aarav Mehta", amount: 640.5, time: "09:14" },
    { id: "TX-51A9", name: "Meera S", amount: 210, time: "09:02" },
    { id: "TX-51A6", name: "Rohit K", amount: 1180, time: "08:47" },
    { id: "TX-51A2", name: "Divya P", amount: 95, time: "08:31" },
  ],
};

export function formatSzt(value: number) {
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}