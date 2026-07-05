"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { paymentSchema, type PaymentFormValues } from "@/lib/validations";
import type { ActionResult } from "@/actions/customers";
import type { InstallmentStatus } from "@/types/db";
import { Decimal } from "@/lib/money";

/**
 * Registra un pago y recalcula el estado de la cuota y del préstamo.
 * Port de PaymentServiceImpl.registerPayment (Java).
 */
export async function registerPayment(
  values: PaymentFormValues
): Promise<ActionResult<{ loanId: number }>> {
  const parsed = paymentSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }
  const v = parsed.data;
  const supabase = await createClient();

  // 1. Guardar el pago
  const { error: payError } = await supabase.from("payments").insert({
    installment_id: v.installmentId,
    payment_date: v.paymentDate,
    amount: v.amount,
    payment_method: v.paymentMethod,
    reference_number: v.referenceNumber || null,
    notes: v.notes || null,
  });
  if (payError) return { ok: false, error: payError.message };

  // 2. Recuperar la cuota y el total pagado
  const { data: installment, error: instError } = await supabase
    .from("installments")
    .select("id, amount, due_date, loan_id")
    .eq("id", v.installmentId)
    .single();
  if (instError || !installment) {
    return { ok: false, error: instError?.message ?? "Cuota no encontrada" };
  }

  const { data: payments, error: paysError } = await supabase
    .from("payments")
    .select("amount")
    .eq("installment_id", v.installmentId);
  if (paysError) return { ok: false, error: paysError.message };

  const totalPaid = (payments ?? []).reduce(
    (acc, p) => acc.plus(p.amount),
    new Decimal(0)
  );

  // 3. Determinar el nuevo estado de la cuota
  const today = new Date().toISOString().slice(0, 10);
  let status: InstallmentStatus;
  if (totalPaid.greaterThanOrEqualTo(installment.amount)) {
    status = "PAID";
  } else if (today > installment.due_date) {
    status = "LATE";
  } else {
    status = "PENDING";
  }

  const { error: updError } = await supabase
    .from("installments")
    .update({ status })
    .eq("id", installment.id);
  if (updError) return { ok: false, error: updError.message };

  // 4. Si todas las cuotas del préstamo están pagadas → préstamo CERRADO
  const { data: siblings, error: sibError } = await supabase
    .from("installments")
    .select("status")
    .eq("loan_id", installment.loan_id);
  if (sibError) return { ok: false, error: sibError.message };

  const allPaid =
    (siblings ?? []).length > 0 && siblings!.every((i) => i.status === "PAID");
  if (allPaid) {
    await supabase
      .from("loans")
      .update({ status: "CLOSED" })
      .eq("id", installment.loan_id);
  }

  revalidatePath(`/loans/${installment.loan_id}`);
  revalidatePath("/loans");
  return { ok: true, data: { loanId: installment.loan_id } };
}
