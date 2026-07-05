import Link from "next/link";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/common/stat-card";
import { Button } from "@/components/ui/button";
import {
  HandCoins,
  Users,
  CheckCircle2,
  Clock,
  ArrowRight,
} from "lucide-react";
import {
  formatCurrency,
  formatDate,
  LOAN_STATUS_LABELS,
  LOAN_STATUS_BADGE,
} from "@/lib/format";
import type { LoanStatus } from "@/types/db";

export default async function DashboardPage() {
  await connection();
  const supabase = await createClient();

  const [{ data: loans }, { count: customerCount }] = await Promise.all([
    supabase
      .from("loans")
      .select("id, principal, status, is_short_term, disbursement_date, customer:customers(first_name, last_name)")
      .order("id", { ascending: false }),
    supabase
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("state", "ACTIVE"),
  ]);

  const all = loans ?? [];
  const active = all.filter((l) => l.status === "ACTIVE");
  const totalPrincipal = active.reduce((s, l) => s + Number(l.principal), 0);
  const shortTerm = all.filter((l) => l.is_short_term).length;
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
        <StatCard label="Total préstamos" value={all.length} icon={HandCoins} />
        <StatCard
          label="Activos"
          value={active.length}
          icon={CheckCircle2}
          accent="text-emerald-600 bg-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-300"
        />
        <StatCard
          label="Capital activo"
          value={formatCurrency(totalPrincipal)}
          icon={Users}
          accent="text-sky-600 bg-sky-100 dark:bg-sky-900/40 dark:text-sky-300"
        />
        <StatCard
          label="Corto plazo"
          value={shortTerm}
          icon={Clock}
          accent="text-amber-600 bg-amber-100 dark:bg-amber-900/40 dark:text-amber-300"
        />
      </div>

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
