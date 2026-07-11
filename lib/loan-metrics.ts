import type { Installment, InstallmentStatus, LoanStatus } from "@/types/db";

/** Fecha de hoy en formato ISO (yyyy-MM-dd) usando la hora local. */
export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Diferencia en días completos entre dos fechas ISO (a - b). */
export function daysBetween(a: string, b: string): number {
  const ms = Date.parse(a) - Date.parse(b);
  return Math.round(ms / 86_400_000);
}

/** Cuota mínima necesaria para calcular métricas (subconjunto de Installment). */
export type MetricInstallment = Pick<
  Installment,
  "due_date" | "amount" | "interest" | "status"
>;

export interface LoanMetrics {
  totalCount: number;
  paidCount: number;
  /** Cuotas sin pagar (PENDING o LATE). */
  pendingCount: number;
  /** Cuotas vencidas y no pagadas (due_date < hoy). */
  overdueCount: number;
  /** Total que aún falta cobrar (suma de cuotas no pagadas). */
  pendingBalance: number;
  /** Suma de cuotas vencidas sin pagar. */
  overdueAmount: number;
  /** Fecha de la próxima cuota sin pagar (la más antigua), o null si no hay. */
  nextDueDate: string | null;
  /** Días de atraso de la cuota vencida más antigua (0 si está al día). */
  overdueDays: number;
  /** Interés ya cobrado (cuotas pagadas). */
  interestEarned: number;
  /** Interés que aún falta cobrar (cuotas no pagadas). */
  interestPending: number;
  /** Interés de las cuotas no pagadas que vencen en el mes indicado. */
  interestThisMonth: number;
  isOverdue: boolean;
}

const isPaid = (s: InstallmentStatus) => s === "PAID";

/**
 * Calcula todas las métricas de seguimiento de un préstamo a partir de sus cuotas.
 * La mora se determina por fecha de vencimiento: una cuota sin pagar cuyo
 * `due_date` ya pasó cuenta como vencida, sin depender del estado LATE.
 */
export function computeLoanMetrics(
  installments: MetricInstallment[],
  today: string = todayISO()
): LoanMetrics {
  const monthPrefix = today.slice(0, 7); // yyyy-MM
  let paidCount = 0;
  let pendingCount = 0;
  let overdueCount = 0;
  let pendingBalance = 0;
  let overdueAmount = 0;
  let interestEarned = 0;
  let interestPending = 0;
  let interestThisMonth = 0;
  let nextDueDate: string | null = null;
  let earliestOverdue: string | null = null;

  for (const i of installments) {
    const amount = Number(i.amount);
    const interest = Number(i.interest);
    if (isPaid(i.status)) {
      paidCount++;
      interestEarned += interest;
      continue;
    }
    // Cuota sin pagar
    pendingCount++;
    pendingBalance += amount;
    interestPending += interest;
    if (i.due_date.slice(0, 7) === monthPrefix) interestThisMonth += interest;
    if (!nextDueDate || i.due_date < nextDueDate) nextDueDate = i.due_date;
    if (i.due_date < today) {
      overdueCount++;
      overdueAmount += amount;
      if (!earliestOverdue || i.due_date < earliestOverdue) {
        earliestOverdue = i.due_date;
      }
    }
  }

  return {
    totalCount: installments.length,
    paidCount,
    pendingCount,
    overdueCount,
    pendingBalance: round2(pendingBalance),
    overdueAmount: round2(overdueAmount),
    nextDueDate,
    overdueDays: earliestOverdue ? daysBetween(today, earliestOverdue) : 0,
    interestEarned: round2(interestEarned),
    interestPending: round2(interestPending),
    interestThisMonth: round2(interestThisMonth),
    isOverdue: overdueCount > 0,
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Indica si un préstamo se considera "vivo" para efectos de cobranza. */
export function isActiveStatus(status: LoanStatus): boolean {
  return status === "ACTIVE" || status === "DEFAULTED";
}
