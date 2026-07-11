"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Eye,
  Trash2,
  Plus,
  Search,
  HandCoins,
  CheckCircle2,
  Wallet,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";

import type { LoanStatus, InterestType } from "@/types/db";
import type { LoanMetrics } from "@/lib/loan-metrics";
import { deleteLoan, updateLoanNotification } from "@/actions/loans";
import {
  formatCurrency,
  formatDate,
  LOAN_STATUS_LABELS,
  LOAN_STATUS_BADGE,
} from "@/lib/format";
import { StatCard } from "@/components/common/stat-card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/** Píldoras de estado en el orden definido por la spec (incluye la opción sintética "Todos"). */
const STATUS_PILLS: { value: string; label: string }[] = [
  { value: "ACTIVE", label: "Activos" },
  { value: "ALL", label: "Todos" },
  { value: "CLOSED", label: "Cerrados" },
  { value: "DEFAULTED", label: "En mora" },
  { value: "CANCELLED", label: "Cancelados" },
  { value: "REFINANCED", label: "Refinanciados" },
];

export interface LoanRow {
  id: number;
  principal: number;
  monthly_interest_rate: number;
  term_months: number;
  interest_type: InterestType;
  is_short_term: boolean;
  status: LoanStatus;
  disbursement_date: string;
  send_notification: string;
  customer: { id: number; first_name: string; last_name: string } | null;
  metrics: LoanMetrics;
}

export function LoansClient({ loans }: { loans: LoanRow[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ACTIVE");
  const [termFilter, setTermFilter] = useState<string>("ALL");
  const [toDelete, setToDelete] = useState<LoanRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const stats = useMemo(() => {
    const active = loans.filter((l) => l.status === "ACTIVE");
    return {
      active: active.length,
      principal: active.reduce((s, l) => s + Number(l.principal), 0),
      interestThisMonth: active.reduce(
        (s, l) => s + l.metrics.interestThisMonth,
        0
      ),
      overdueLoans: loans.filter((l) => l.metrics.isOverdue).length,
      overdueAmount: loans.reduce((s, l) => s + l.metrics.overdueAmount, 0),
    };
  }, [loans]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return loans
      .filter((l) => {
        if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
        if (termFilter === "short" && !l.is_short_term) return false;
        if (termFilter === "long" && l.is_short_term) return false;
        if (!q) return true;
        const name = l.customer
          ? `${l.customer.first_name} ${l.customer.last_name}`.toLowerCase()
          : "";
        return (
          name.includes(q) ||
          String(l.principal).includes(q) ||
          String(l.id).includes(q)
        );
      })
      // Los préstamos con más días de atraso primero; el resto por ID desc.
      .sort((a, b) => {
        if (a.metrics.overdueDays !== b.metrics.overdueDays) {
          return b.metrics.overdueDays - a.metrics.overdueDays;
        }
        return b.id - a.id;
      });
  }, [loans, search, statusFilter, termFilter]);

  async function toggleNotification(loan: LoanRow, checked: boolean) {
    const res = await updateLoanNotification(loan.id, checked);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(checked ? "Notificaciones activadas" : "Notificaciones desactivadas");
    router.refresh();
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    const res = await deleteLoan(toDelete.id);
    setDeleting(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Préstamo eliminado");
    setToDelete(null);
    router.refresh();
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Préstamos</h1>
          <p className="text-sm text-muted-foreground">
            Gestiona los préstamos y su seguimiento.
          </p>
        </div>
        <Button nativeButton={false} render={<Link href="/loans/new" />}>
          <Plus className="size-4" />
          Nuevo préstamo
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Activos"
          value={stats.active}
          icon={CheckCircle2}
          hint={`${formatCurrency(stats.principal)} en capital`}
          accent="text-emerald-600 bg-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-300"
        />
        <StatCard
          label="Interés este mes"
          value={formatCurrency(stats.interestThisMonth)}
          icon={TrendingUp}
          hint="Cuotas activas que vencen este mes"
          accent="text-sky-600 bg-sky-100 dark:bg-sky-900/40 dark:text-sky-300"
        />
        <StatCard
          label="En mora"
          value={stats.overdueLoans}
          icon={AlertTriangle}
          hint={`${formatCurrency(stats.overdueAmount)} por cobrar`}
          accent="text-red-600 bg-red-100 dark:bg-red-900/40 dark:text-red-300"
        />
        <StatCard
          label="Capital activo"
          value={formatCurrency(stats.principal)}
          icon={Wallet}
          accent="text-amber-600 bg-amber-100 dark:bg-amber-900/40 dark:text-amber-300"
        />
      </div>

      <div className="rounded-xl border bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por cliente, monto, ID…"
                className="pl-8"
              />
            </div>
            <Select
              value={termFilter}
              onValueChange={(v) => setTermFilter((v as string) ?? "ALL")}
            >
              <SelectTrigger className="sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos los plazos</SelectItem>
                <SelectItem value="short">Corto plazo</SelectItem>
                <SelectItem value="long">Largo plazo</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="-mb-1 flex gap-1.5 overflow-x-auto pb-1">
            {STATUS_PILLS.map((pill) => {
              const active = statusFilter === pill.value;
              return (
                <button
                  key={pill.value}
                  type="button"
                  onClick={() => setStatusFilter(pill.value)}
                  aria-pressed={active}
                  className={`whitespace-nowrap rounded-full border px-3 py-1 text-sm font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-transparent text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <HandCoins className="size-6 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">
              {loans.length === 0
                ? "Aún no hay préstamos registrados."
                : "No se encontraron préstamos con esos filtros."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead className="text-right">Tasa</TableHead>
                  <TableHead className="min-w-32">Progreso</TableHead>
                  <TableHead className="text-right">Saldo</TableHead>
                  <TableHead>Próx. venc.</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-center">Notif.</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((l) => (
                  <TableRow
                    key={l.id}
                    role="link"
                    tabIndex={0}
                    onClick={() => router.push(`/loans/${l.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(`/loans/${l.id}`);
                      }
                    }}
                    className="cursor-pointer transition-colors hover:bg-muted/50"
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {l.metrics.isOverdue && (
                          <span
                            className="size-2 shrink-0 rounded-full bg-red-500"
                            aria-hidden
                          />
                        )}
                        <span>
                          {l.customer
                            ? `${l.customer.first_name} ${l.customer.last_name}`
                            : "—"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(Number(l.principal))}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {l.monthly_interest_rate}%
                    </TableCell>
                    <TableCell>
                      <ProgressCell metrics={l.metrics} />
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatCurrency(l.metrics.pendingBalance)}
                    </TableCell>
                    <TableCell>
                      {l.metrics.nextDueDate ? (
                        <div className="flex flex-col">
                          <span className="text-sm">
                            {formatDate(l.metrics.nextDueDate)}
                          </span>
                          {l.metrics.overdueDays > 0 && (
                            <span className="text-xs font-medium text-red-600 dark:text-red-400">
                              {l.metrics.overdueDays} d atraso
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${LOAN_STATUS_BADGE[l.status]}`}
                      >
                        {LOAN_STATUS_LABELS[l.status]}
                      </span>
                    </TableCell>
                    <TableCell
                      className="text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Switch
                        checked={l.send_notification === "S"}
                        onCheckedChange={(c) => toggleNotification(l, c === true)}
                      />
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          nativeButton={false}
                          render={<Link href={`/loans/${l.id}`} />}
                          aria-label="Ver detalle"
                        >
                          <Eye className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setToDelete(l)}
                          aria-label="Eliminar"
                          className="text-destructive"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar préstamo?</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminarán también sus cuotas y pagos asociados. Esta acción no
              se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleting}
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** Barra de progreso de cuotas pagadas con etiqueta "pagadas/total". */
function ProgressCell({ metrics }: { metrics: LoanMetrics }) {
  const { paidCount, totalCount, isOverdue } = metrics;
  const pct = totalCount > 0 ? (paidCount / totalCount) * 100 : 0;
  return (
    <div className="flex min-w-28 flex-col gap-1">
      <span className="text-xs text-muted-foreground">
        {paidCount}/{totalCount} cuotas
      </span>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full ${isOverdue ? "bg-red-500" : "bg-emerald-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
