"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2, Plus, FileDown, Calculator, ArrowLeft } from "lucide-react";

import {
  loanSchema,
  type LoanFormValues,
  type LoanFormInput,
} from "@/lib/validations";
import { createLoan, simulateLoan } from "@/actions/loans";
import { summarize, type ScheduledInstallment } from "@/lib/amortization";
import { exportAmortizationPdf } from "@/lib/pdf/amortization-pdf";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Customer } from "@/types/db";

import { CustomerDialog } from "@/components/customers/customer-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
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

const today = new Date().toISOString().slice(0, 10);

export function LoanForm({ customers: initial }: { customers: Customer[] }) {
  const router = useRouter();
  const [customers, setCustomers] = useState(initial);
  const [customerDialog, setCustomerDialog] = useState(false);
  const [installments, setInstallments] = useState<ScheduledInstallment[]>([]);
  const [simulating, setSimulating] = useState(false);

  useEffect(() => setCustomers(initial), [initial]);

  const {
    register,
    control,
    handleSubmit,
    trigger,
    getValues,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LoanFormInput, unknown, LoanFormValues>({
    resolver: zodResolver(loanSchema),
    defaultValues: {
      customerId: undefined,
      principal: undefined,
      monthlyInterestRate: undefined,
      termMonths: undefined,
      interestType: "SIMPLE",
      isShortTerm: false,
      shortTermEndDate: "",
      disbursementDate: today,
    },
  });

  const isShortTerm = watch("isShortTerm");
  const summary = installments.length
    ? summarize(installments, Number(getValues("principal")) || 0)
    : null;

  async function handleSimulate() {
    const valid = await trigger();
    if (!valid) return;
    setSimulating(true);
    const res = await simulateLoan(getValues() as LoanFormValues);
    setSimulating(false);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setInstallments(res.data.installments);
  }

  function handleExportPdf() {
    if (!installments.length) return;
    const v = getValues();
    const customer = customers.find((c) => c.id === Number(v.customerId));
    exportAmortizationPdf(
      {
        customerName: customer
          ? `${customer.first_name} ${customer.last_name}`
          : "Cliente",
        principal: Number(v.principal),
        monthlyInterestRate: Number(v.monthlyInterestRate),
        termMonths: Number(v.termMonths),
        interestType: v.interestType,
        disbursementDate: v.disbursementDate,
      },
      installments
    );
  }

  async function onSubmit(values: LoanFormValues) {
    const res = await createLoan(values);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Préstamo registrado");
    router.push(`/loans/${res.data.id}`);
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => router.push("/loans")}
          aria-label="Volver"
        >
          <ArrowLeft className="size-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Nuevo préstamo</h1>
          <p className="text-sm text-muted-foreground">
            Completa los datos y simula las cuotas antes de registrar.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Cliente */}
            <div className="md:col-span-2">
              <Label className="mb-1.5">Cliente</Label>
              <div className="flex gap-2">
                <Controller
                  control={control}
                  name="customerId"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? null}
                      onValueChange={(v) => field.onChange(v)}
                    >
                      <SelectTrigger className="w-full flex-1">
                        <SelectValue placeholder="Selecciona un cliente">
                          {(val: number | null) => {
                            const c = customers.find((x) => x.id === val);
                            return c ? `${c.first_name} ${c.last_name}` : null;
                          }}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {customers.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.first_name} {c.last_name} · {c.document_number}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setCustomerDialog(true)}
                  aria-label="Nuevo cliente"
                >
                  <Plus className="size-4" />
                </Button>
              </div>
              {errors.customerId && (
                <p className="mt-1 text-xs text-destructive">
                  {errors.customerId.message}
                </p>
              )}
            </div>

            <FormField label="Monto principal" error={errors.principal?.message}>
              <Input
                type="number"
                step="0.01"
                placeholder="Ej: 10000"
                {...register("principal")}
              />
            </FormField>

            <FormField
              label="Tasa de interés mensual (%)"
              error={errors.monthlyInterestRate?.message}
            >
              <Input
                type="number"
                step="0.01"
                placeholder="Ej: 2.5"
                {...register("monthlyInterestRate")}
              />
            </FormField>

            <FormField label="Plazo (meses)" error={errors.termMonths?.message}>
              <Input type="number" placeholder="Ej: 12" {...register("termMonths")} />
            </FormField>

            <FormField label="Tipo de interés" error={errors.interestType?.message}>
              <Controller
                control={control}
                name="interestType"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SIMPLE">Interés simple</SelectItem>
                      <SelectItem value="FRENCH">Sistema francés</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField
              label="Fecha de desembolso"
              error={errors.disbursementDate?.message}
            >
              <Input type="date" {...register("disbursementDate")} />
            </FormField>

            <div className="flex items-center gap-2 md:col-span-1">
              <Controller
                control={control}
                name="isShortTerm"
                render={({ field }) => (
                  <Checkbox
                    id="isShortTerm"
                    checked={field.value}
                    onCheckedChange={(c) => field.onChange(c === true)}
                  />
                )}
              />
              <Label htmlFor="isShortTerm" className="cursor-pointer">
                Préstamo de corto plazo
              </Label>
            </div>

            {isShortTerm && (
              <FormField
                label="Fecha fin de pago"
                error={errors.shortTermEndDate?.message}
              >
                <Input type="date" {...register("shortTermEndDate")} />
              </FormField>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={handleSimulate} disabled={simulating}>
              {simulating ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Calculator className="size-4" />
              )}
              Simular cuotas
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleExportPdf}
              disabled={!installments.length}
            >
              <FileDown className="size-4" />
              Exportar PDF
            </Button>
          </div>
        </div>

        {summary && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <SummaryCard label="Total a pagar" value={formatCurrency(summary.totalAmount)} accent="text-primary" />
            <SummaryCard label="Total intereses" value={formatCurrency(summary.totalInterest)} accent="text-emerald-600" />
            <SummaryCard label="Capital inicial" value={formatCurrency(summary.principal)} accent="text-slate-600" />
            <SummaryCard label="Ganancia" value={formatCurrency(summary.profit)} accent="text-amber-600" />
          </div>
        )}

        {installments.length > 0 && (
          <div className="rounded-xl border bg-card shadow-sm">
            <div className="border-b px-5 py-4">
              <h2 className="font-semibold">Tabla de cuotas simulada</h2>
            </div>
            <div className="max-h-[420px] overflow-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card">
                  <TableRow>
                    <TableHead>N°</TableHead>
                    <TableHead>Vencimiento</TableHead>
                    <TableHead className="text-right">Cuota</TableHead>
                    <TableHead className="text-right">Interés</TableHead>
                    <TableHead className="text-right">Capital</TableHead>
                    <TableHead className="text-right">Saldo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {installments.map((it) => (
                    <TableRow key={it.number}>
                      <TableCell>{it.number}</TableCell>
                      <TableCell>{formatDate(it.dueDate)}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(it.amount)}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatCurrency(it.interest)}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatCurrency(it.principalPart)}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatCurrency(it.remainingBalance)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => router.push("/loans")}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="size-4 animate-spin" />}
            Registrar préstamo
          </Button>
        </div>
      </form>

      <CustomerDialog
        open={customerDialog}
        onOpenChange={setCustomerDialog}
        showState={false}
        onSaved={(id) => {
          router.refresh();
          if (id) setValue("customerId", id, { shouldValidate: true });
        }}
      />
    </div>
  );
}

function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={`mt-1 text-lg font-semibold ${accent}`}>{value}</p>
    </div>
  );
}
