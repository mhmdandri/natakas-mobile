import { Banknote, Building2, Smartphone, type LucideIcon } from "lucide-react-native";
import type {
  Account,
  AccountPayload,
  AccountType,
  AddAccountFormData,
  Summary,
} from "@/types/account";

export type AccountTypeStyle = {
  icon: LucideIcon;
  bgClass: string;
  hex: string;
};

export const accountTypeStyles: Record<AccountType, AccountTypeStyle> = {
  bank: { icon: Building2, bgClass: "bg-blue-500", hex: "#3b82f6" },
  "e-wallet": { icon: Smartphone, bgClass: "bg-purple-500", hex: "#a855f7" },
  cash: { icon: Banknote, bgClass: "bg-emerald-500", hex: "#10b981" },
};

export const buildAccountNumber = (account: Account): string => {
  const num = account.number?.trim();
  if (!num) return "-";
  if (account.type === "bank") {
    return num.length <= 4 ? `***${num}` : `***${num.slice(-4)}`;
  }
  if (account.type === "e-wallet") {
    if (num.length <= 4) return num;
    if (num.length <= 8) {
      return `${num.slice(0, 2)}****${num.slice(-2)}`;
    }
    return `${num.slice(0, 4)}****${num.slice(-4)}`;
  }
  return num;
};

export function getAccountNumberFieldMeta(type: AccountType): {
  visible: boolean;
  label: string;
  placeholder: string;
} {
  if (type === "e-wallet") {
    return {
      visible: true,
      label: "No. HP / ID E-Wallet (Opsional)",
      placeholder: "Contoh: 0812-3456-7890",
    };
  }
  if (type === "bank") {
    return {
      visible: true,
      label: "No. Rekening (Opsional)",
      placeholder: "Contoh: 1234-5678-90",
    };
  }
  return {
    visible: false,
    label: "",
    placeholder: "",
  };
}

export const createAccountPayload = (
  formData: AddAccountFormData,
): AccountPayload => ({
  name: formData.name.trim(),
  type: formData.type,
  first_balance: Number(formData.first_balance) || 0,
  number: formData.type === "cash" ? null : formData.number?.trim() || null,
  currency: formData.currency?.trim() || "IDR",
  scope: "personal",
  is_shared: false,
  is_active: true,
});

export const createInitialAccountForm = (
  defaultCurrency = "IDR",
): AddAccountFormData => ({
  name: "",
  number: "",
  type: "bank",
  currency: defaultCurrency || "IDR",
  first_balance: 0,
});

export function calculateAccountTotalsByCurrency(
  accounts: Account[],
): Summary[] {
  const map = new Map<string, Summary>();

  for (const acc of accounts) {
    const currency = acc.currency ?? "IDR";
    const balance = acc.balance ?? 0;

    if (!map.has(currency)) {
      map.set(currency, {
        currency,
        totalBalance: 0,
        totalBankBalance: 0,
        totalEWalletBalance: 0,
        totalCashBalance: 0,
      });
    }

    const s = map.get(currency)!;
    s.totalBalance += balance;

    if (acc.type === "bank") s.totalBankBalance += balance;
    else if (acc.type === "e-wallet") s.totalEWalletBalance += balance;
    else if (acc.type === "cash") s.totalCashBalance += balance;
  }

  return Array.from(map.values()).sort((a, b) =>
    a.currency === "IDR"
      ? -1
      : b.currency === "IDR"
        ? 1
        : a.currency.localeCompare(b.currency),
  );
}

export const CURRENCIES = [
  { code: "IDR", label: "Rupiah (IDR)", symbol: "Rp" },
  { code: "SGD", label: "Singapore Dollar (SGD)", symbol: "S$" },
  { code: "MYR", label: "Malaysian Ringgit (MYR)", symbol: "RM" },
  { code: "THB", label: "Thai Baht (THB)", symbol: "฿" },
  { code: "PHP", label: "Philippine Peso (PHP)", symbol: "₱" },
  { code: "VND", label: "Vietnamese Dong (VND)", symbol: "₫" },
  { code: "JPY", label: "Japanese Yen (JPY)", symbol: "¥" },
  { code: "CNY", label: "Chinese Yuan (CNY)", symbol: "¥" },
  { code: "KRW", label: "South Korean Won (KRW)", symbol: "₩" },
  { code: "INR", label: "Indian Rupee (INR)", symbol: "₹" },
  { code: "USD", label: "US Dollar (USD)", symbol: "$" },
  { code: "CAD", label: "Canadian Dollar (CAD)", symbol: "C$" },
  { code: "BRL", label: "Brazilian Real (BRL)", symbol: "R$" },
  { code: "MXN", label: "Mexican Peso (MXN)", symbol: "$" },
  { code: "EUR", label: "Euro (EUR)", symbol: "€" },
  { code: "GBP", label: "British Pound (GBP)", symbol: "£" },
  { code: "CHF", label: "Swiss Franc (CHF)", symbol: "CHF" },
  { code: "SEK", label: "Swedish Krona (SEK)", symbol: "kr" },
  { code: "NOK", label: "Norwegian Krone (NOK)", symbol: "kr" },
  { code: "DKK", label: "Danish Krone (DKK)", symbol: "kr" },
  { code: "SAR", label: "Saudi Riyal (SAR)", symbol: "﷼" },
  { code: "AED", label: "UAE Dirham (AED)", symbol: "د.إ" },
  { code: "AUD", label: "Australian Dollar (AUD)", symbol: "A$" },
  { code: "NZD", label: "New Zealand Dollar (NZD)", symbol: "NZ$" },
  { code: "ZAR", label: "South African Rand (ZAR)", symbol: "R" },
] as const;

export const getCurrencyByCode = (code?: string) =>
  CURRENCIES.find((c) => c.code === code);

export const getCurrencySymbol = (code?: string) =>
  getCurrencyByCode(code)?.symbol ?? "Rp";

export const formatMoney = (amount: number, currency = "IDR") => {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: currency || "IDR",
      maximumFractionDigits: 0,
    }).format(safe);
  } catch {
    const symbol = getCurrencySymbol(currency);
    return `${symbol} ${Math.round(safe).toLocaleString("id-ID")}`;
  }
};
