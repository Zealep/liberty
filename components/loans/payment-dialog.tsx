"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import {
  paymentSchema,
  type PaymentFormValues,
  type PaymentFormInput,
} from "@/lib/validations";
import { registerPayment } from "@/actions/payments";
import { formatCurrency, formatDate, PAYMENT_METHODS } from "@/lib/format";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface PayableInstallment {
  id: number;
  number: number;
  due_date: string;
  amount: number;
}

const today = new Date().toISOString().slice(0, 10);

export function PaymentDialog({
  open,
  onOpenChange,
  installment,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  installment: PayableInstallment | null;
  onSaved?: () => void;
}) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PaymentFormInput, unknown, PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
  });

  useEffect(() => {
    if (open && installment) {
      reset({
        installmentId: installment.id,
        amount: installment.amount,
        paymentMethod: "CASH",
        paymentDate: today,
        referenceNumber: "",
        notes: "",
      });
    }
  }, [open, installment, reset]);

  async function onSubmit(values: PaymentFormValues) {
    const res = await registerPayment(values);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success("Pago registrado");
    onOpenChange(false);
    onSaved?.();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar pago</DialogTitle>
          <DialogDescription>
            {installment &&
              `Cuota N° ${installment.number} · Vence ${formatDate(installment.due_date)} · ${formatCurrency(installment.amount)}`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <input type="hidden" {...register("installmentId")} />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Monto del pago</Label>
              <Input type="number" step="0.01" {...register("amount")} />
              {errors.amount && (
                <p className="text-xs text-destructive">{errors.amount.message}</p>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Fecha de pago</Label>
              <Input type="date" {...register("paymentDate")} />
              {errors.paymentDate && (
                <p className="text-xs text-destructive">
                  {errors.paymentDate.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Método de pago</Label>
            <Controller
              control={control}
              name="paymentMethod"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecciona un método" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.paymentMethod && (
              <p className="text-xs text-destructive">
                {errors.paymentMethod.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Número de referencia (opcional)</Label>
            <Input {...register("referenceNumber")} placeholder="N° de operación" />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Notas (opcional)</Label>
            <Textarea {...register("notes")} placeholder="Observaciones del pago" />
          </div>

          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              Registrar pago
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
