"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { loanSchema, type LoanFormValues } from "@/lib/validations";
import {
  generateInstallments,
  summarize,
  type ScheduledInstallment,
} from "@/lib/amortization";
import type { ActionResult } from "@/actions/customers";
import type { LoanStatus } from "@/types/db";

/** Simula la tabla de cuotas sin persistir (equivale a POST /installments/simulate). */
export async function simulateLoan(values: LoanFormValues): Promise<
  ActionResult<{ installments: ScheduledInstallment[]; summary: ReturnType<typeof summarize> }>
> {
  const parsed = loanSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const installments = generateInstallments({
    principal: parsed.data.principal,
    monthlyInterestRate: parsed.data.monthlyInterestRate,
    termMonths: parsed.data.termMonths,
    interestType: parsed.data.interestType,
    disbursementDate: parsed.data.disbursementDate,
  });

  return {
    ok: true,
    data: {
      installments,
      summary: summarize(installments, parsed.data.principal),
    },
  };
}

/** Crea el préstamo y genera sus cuotas (equivale a POST /loans). */
export async function createLoan(
  values: LoanFormValues
): Promise<ActionResult<{ id: number }>> {
  const parsed = loanSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }
  const v = parsed.data;
  const supabase = await createClient();

  const { data: loan, error: loanError } = await supabase
    .from("loans")
    .insert({
      customer_id: v.customerId,
      principal: v.principal,
      monthly_interest_rate: v.monthlyInterestRate,
      term_months: v.termMonths,
      interest_type: v.interestType,
      is_short_term: v.isShortTerm,
      disbursement_date: v.disbursementDate,
      short_term_end_date: v.isShortTerm ? v.shortTermEndDate || null : null,
    })
    .select("id")
    .single();

  if (loanError) return { ok: false, error: loanError.message };

  const schedule = generateInstallments({
    principal: v.principal,
    monthlyInterestRate: v.monthlyInterestRate,
    termMonths: v.termMonths,
    interestType: v.interestType,
    disbursementDate: v.disbursementDate,
  });

  const { error: instError } = await supabase.from("installments").insert(
    schedule.map((s) => ({
      loan_id: loan.id,
      number: s.number,
      due_date: s.dueDate,
      amount: s.amount,
      interest: s.interest,
      principal_part: s.principalPart,
      remaining_balance: s.remainingBalance,
    }))
  );

  if (instError) {
    // Compensación: si fallan las cuotas, eliminar el préstamo recién creado.
    await supabase.from("loans").delete().eq("id", loan.id);
    return { ok: false, error: instError.message };
  }

  revalidatePath("/loans");
  return { ok: true, data: { id: loan.id } };
}

export async function deleteLoan(id: number): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("loans").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/loans");
  return { ok: true, data: undefined };
}

export async function updateLoanNotification(
  id: number,
  sendNotification: boolean
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("loans")
    .update({ send_notification: sendNotification ? "S" : "N" })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/loans");
  return { ok: true, data: undefined };
}

export async function updateLoanStatus(
  id: number,
  status: LoanStatus
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("loans").update({ status }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/loans");
  revalidatePath(`/loans/${id}`);
  return { ok: true, data: undefined };
}
