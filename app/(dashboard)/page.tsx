import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/common/stat-card";
import { Button } from "@/components/ui/button";
import {
  HandCoins,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import {
  formatCurrency,
  formatDate,
  LOAN_STATUS_LABELS,
  LOAN_STATUS_BADGE,
} from "@/lib/format";
import {
  computeLoanMetrics,
  isActiveStatus,
  type MetricInstallment,
} from "@/lib/loan-metrics";
import type { LoanStatus } from "@/types/db";

export default async function DashboardPage() {
  await connection();
  const supabase = await createClient();

  const [{ data: loans }, { count: customerCount }] = await Promise.all([
    supabase
      .from("loans")
      .select(
        "id, principal, status, is_short_term, disbursement_date, customer:customers(first_name, last_name), installments(due_date, amount, interest, status)"
      )
      .order("id", { ascending: false }),
    supabase
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("state", "ACTIVE"),
  ]);

  const all = (loans ?? []).map((l) => ({
    ...l,
    metrics: computeLoanMetrics((l.installments ?? []) as MetricInstallment[]),
  }));
  const active = all.filter((l) => l.status === "ACTIVE");
  const totalPrincipal = active.reduce((s, l) => s + Number(l.principal), 0);

  // Interés: esperado este mes, ya cobrado (histórico) y en mora.
  const interestThisMonth = active.reduce(
    (s, l) => s + l.metrics.interestThisMonth,
    0
  );
  const interestEarned = all.reduce((s, l) => s + l.metrics.interestEarned, 0);
  const overdue = all.filter((l) => isActiveStatus(l.status) && l.metrics.isOverdue);
  const overdueAmount = overdue.reduce((s, l) => s + l.metrics.overdueAmount, 0);
  const recent = all.slice(0, 5);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Resumen general de tu cartera de préstamos
          </p>
        </div>
        <Button nativeButton={false} render={<Link href="/loans/new" />}>
          Nuevo préstamo
          <ArrowRight className="size-4" />
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Interés este mes"
          value={formatCurrency(interestThisMonth)}
          icon={TrendingUp}
          hint="Cuotas activas que vencen este mes"
          accent="text-sky-600 bg-sky-100 dark:bg-sky-900/40 dark:text-sky-300"
        />
        <StatCard
          label="Interés cobrado"
          value={formatCurrency(interestEarned)}
          icon={CheckCircle2}
          hint="Ganancia realizada acumulada"
          accent="text-emerald-600 bg-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-300"
        />
        <StatCard
          label="Capital activo"
          value={formatCurrency(totalPrincipal)}
          icon={HandCoins}
          hint={`${active.length} préstamos · ${customerCount ?? 0} clientes`}
          accent="text-amber-600 bg-amber-100 dark:bg-amber-900/40 dark:text-amber-300"
        />
        <StatCard
          label="En mora"
          value={overdue.length}
          icon={AlertTriangle}
          hint={`${formatCurrency(overdueAmount)} por cobrar`}
          accent="text-red-600 bg-red-100 dark:bg-red-900/40 dark:text-red-300"
        />
      </div>

      {overdue.length > 0 && (
        <Link
          href="/cobranza"
          className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-5 py-4 transition-colors hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:hover:bg-red-950/50"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="size-5 text-red-600 dark:text-red-400" />
            <div>
              <p className="font-medium text-red-800 dark:text-red-200">
                Tienes {overdue.length}{" "}
                {overdue.length === 1 ? "préstamo" : "préstamos"} con cuotas
                vencidas
              </p>
              <p className="text-sm text-red-700/80 dark:text-red-300/80">
                {formatCurrency(overdueAmount)} pendiente de cobro
              </p>
            </div>
          </div>
          <ArrowRight className="size-5 shrink-0 text-red-600 dark:text-red-400" />
        </Link>
      )}

      <div className="rounded-xl border bg-card shadow-sm">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="font-semibold">Préstamos recientes</h2>
          <Link
            href="/loans"
            className="text-sm font-medium text-primary hover:underline"
          >
            Ver todos
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">
            Aún no hay préstamos registrados.
          </p>
        ) : (
          <ul className="divide-y">
            {recent.map((l) => {
              const customer = Array.isArray(l.customer) ? l.customer[0] : l.customer;
              return (
                <li key={l.id}>
                  <Link
                    href={`/loans/${l.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {customer
                          ? `${customer.first_name} ${customer.last_name}`
                          : "Cliente"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Desembolso: {formatDate(l.disbursement_date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">
                        {formatCurrency(Number(l.principal))}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${LOAN_STATUS_BADGE[l.status as LoanStatus]}`}
                      >
                        {LOAN_STATUS_LABELS[l.status as LoanStatus]}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
