import { format, parseISO } from "date-fns";
import type { InstallmentStatus, LoanStatus } from "@/types/db";

/** Moneda en soles, p. ej. "S/. 1,234.56". */
export function formatCurrency(value: number | string): string {
  const n = typeof value === "string" ? Number(value) : value;
  return `S/. ${n.toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Fecha ISO (yyyy-MM-dd) → dd/MM/yyyy. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return format(parseISO(iso), "dd/MM/yyyy");
  } catch {
    return iso;
  }
}

// ───────────────── Etiquetas (portadas de los pipes de Angular) ─────────────────

export const LOAN_STATUS_LABELS: Record<LoanStatus, string> = {
  ACTIVE: "Activo",
  CLOSED: "Cerrado",
  CANCELLED: "Cancelado",
  DEFAULTED: "En Mora",
  REFINANCED: "Refinanciado",
};

export const INSTALLMENT_STATUS_LABELS: Record<InstallmentStatus, string> = {
  PENDING: "Pendiente",
  PAID: "Pagado",
  LATE: "Atrasado",
};

export const PAYMENT_METHODS: { value: string; label: string }[] = [
  { value: "CASH", label: "Efectivo" },
  { value: "BANK_TRANSFER", label: "Transferencia Bancaria" },
  { value: "CREDIT_CARD", label: "Tarjeta de Crédito" },
  { value: "DEBIT_CARD", label: "Tarjeta de Débito" },
  { value: "CHECK", label: "Cheque" },
  { value: "DIGITAL_WALLET", label: "Billetera Digital" },
];

export function paymentMethodLabel(value: string): string {
  return PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value;
}

// ───────────────── Clases de color para badges de estado ─────────────────

export const LOAN_STATUS_BADGE: Record<LoanStatus, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  CLOSED: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300",
  CANCELLED: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  DEFAULTED: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  REFINANCED: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
};

export const INSTALLMENT_STATUS_BADGE: Record<InstallmentStatus, string> = {
  PENDING: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  PAID: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  LATE: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

export const LOAN_STATUS_OPTIONS = Object.entries(LOAN_STATUS_LABELS).map(
  ([value, label]) => ({ value: value as LoanStatus, label })
);
