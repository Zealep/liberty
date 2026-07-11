"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, CreditCard } from "lucide-react";

import {
  formatCurrency,
  formatDate,
  paymentMethodLabel,
  LOAN_STATUS_LABELS,
  LOAN_STATUS_BADGE,
  INSTALLMENT_STATUS_LABELS,
  INSTALLMENT_STATUS_BADGE,
} from "@/lib/format";
import { computeLoanMetrics } from "@/lib/loan-metrics";
import type {
  Customer,
  Installment,
  Loan,
  InstallmentStatus,
} from "@/types/db";
import {
  PaymentDialog,
  type PayableInstallment,
} from "@/components/loans/payment-dialog";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface PaymentRow {
  id: number;
  payment_date: string;
  amount: number;
  payment_method: string;
  installmentNumber: number;
}

export function LoanDetail({
  loan,
  customer,
  installments,
  payments,
}: {
  loan: Loan;
  customer: Customer | null;
  installments: Installment[];
  payments: PaymentRow[];
}) {
  const router = useRouter();
  const [paying, setPaying] = useState<PayableInstallment | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const metrics = computeLoanMetrics(installments);

  function openPay(i: Installment) {
    setPaying({
      id: i.id,
      number: i.number,
      due_date: i.due_date,
      amount: Number(i.amount),
    });
    setDialogOpen(true);
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          nativeButton={false}
          render={<Link href="/loans" />}
          aria-label="Volver"
        >
          <ArrowLeft className="size-4" />
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">
          Préstamo #{loan.id}
        </h1>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${LOAN_STATUS_BADGE[loan.status]}`}
        >
          {LOAN_STATUS_LABELS[loan.status]}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <InfoCard label="Cliente">
          <p className="text-lg font-semibold">
            {customer ? `${customer.first_name} ${customer.last_name}` : "—"}
          </p>
          {customer?.email && (
            <p className="text-sm text-muted-foreground">{customer.email}</p>
          )}
        </InfoCard>
        <InfoCard label="Monto del préstamo">
          <p className="text-lg font-semibold">
            {formatCurrency(Number(loan.principal))}
          </p>
          <p className="text-sm text-muted-foreground">
            {loan.monthly_interest_rate}% mensual ·{" "}
            {loan.interest_type === "SIMPLE" ? "Simple" : "Francés"}
          </p>
        </InfoCard>
        <InfoCard label="Plazo">
          <p className="text-lg font-semibold">{loan.term_months} meses</p>
          <p className="text-sm text-muted-foreground">
            Desembolso: {formatDate(loan.disbursement_date)}
          </p>
        </InfoCard>
      </div>

      {/* Resumen de seguimiento */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile
          label="Progreso"
          value={`${metrics.paidCount}/${metrics.totalCount}`}
          hint="cuotas pagadas"
        />
        <MetricTile
          label="Saldo pendiente"
          value={formatCurrency(metrics.pendingBalance)}
          hint="por cobrar"
        />
        <MetricTile
          label="Interés cobrado"
          value={formatCurrency(metrics.interestEarned)}
          hint={`de ${formatCurrency(metrics.interestEarned + metrics.interestPending)} total`}
        />
        <MetricTile
          label="Estado de pago"
          value={metrics.isOverdue ? `${metrics.overdueDays} d atraso` : "Al día"}
          hint={
            metrics.nextDueDate
              ? `próx. ${formatDate(metrics.nextDueDate)}`
              : "sin cuotas pendientes"
          }
          danger={metrics.isOverdue}
        />
      </div>

      {/* Cuotas */}
      <div className="rounded-xl border bg-card shadow-sm">
        <div className="border-b px-5 py-4">
          <h2 className="font-semibold">Cuotas del préstamo</h2>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>N°</TableHead>
                <TableHead>Vencimiento</TableHead>
                <TableHead className="text-right">Monto</TableHead>
                <TableHead className="text-right">Interés</TableHead>
                <TableHead className="text-right">Capital</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acción</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {installments.map((i) => {
                const status = i.status as InstallmentStatus;
                const payable = status !== "PAID";
                return (
                  <TableRow key={i.id}>
                    <TableCell className="font-medium">{i.number}</TableCell>
                    <TableCell>{formatDate(i.due_date)}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(Number(i.amount))}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatCurrency(Number(i.interest))}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatCurrency(Number(i.principal_part))}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${INSTALLMENT_STATUS_BADGE[status]}`}
                      >
                        {INSTALLMENT_STATUS_LABELS[status]}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {payable ? (
                        <Button size="sm" variant="outline" onClick={() => openPay(i)}>
                          <CreditCard className="size-4" />
                          Pagar
                        </Button>
                      ) : (
                        <CheckCircle2 className="ml-auto size-5 text-emerald-600" />
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Historial de pagos */}
      <div className="rounded-xl border bg-card shadow-sm">
        <div className="border-b px-5 py-4">
          <h2 className="font-semibold">Historial de pagos</h2>
        </div>
        {payments.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">
            Aún no se han registrado pagos.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead className="text-right">Monto</TableHead>
                  <TableHead className="text-center">Cuota</TableHead>
                  <TableHead>Método</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{formatDate(p.payment_date)}</TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(Number(p.amount))}
                    </TableCell>
                    <TableCell className="text-center text-muted-foreground">
                      N° {p.installmentNumber}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {paymentMethodLabel(p.payment_method)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <PaymentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        installment={paying}
        onSaved={() => router.refresh()}
      />
    </div>
  );
}

function MetricTile({
  label,
  value,
  hint,
  danger,
}: {
  label: string;
  value: string;
  hint?: string;
  danger?: boolean;
}) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      <p
        className={`mt-1.5 text-xl font-semibold ${danger ? "text-red-600 dark:text-red-400" : ""}`}
      >
        {value}
      </p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function InfoCard({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-sm">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      <div className="mt-2">{children}</div>
    </div>
  );
}
