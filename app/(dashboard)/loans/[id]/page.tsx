import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LoanDetail } from "@/components/loans/loan-detail";

export default async function LoanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const loanId = Number(id);
  if (!Number.isFinite(loanId)) notFound();

  const supabase = await createClient();

  const { data: loan } = await supabase
    .from("loans")
    .select("*, customer:customers(*)")
    .eq("id", loanId)
    .single();

  if (!loan) notFound();

  const [{ data: installments }, { data: paymentsRaw }] = await Promise.all([
    supabase
      .from("installments")
      .select("*")
      .eq("loan_id", loanId)
      .order("number", { ascending: true }),
    supabase
      .from("payments")
      .select(
        "id, payment_date, amount, payment_method, installment:installments!inner(number, loan_id)"
      )
      .eq("installment.loan_id", loanId)
      .order("payment_date", { ascending: false }),
  ]);

  const customer = Array.isArray(loan.customer)
    ? (loan.customer[0] ?? null)
    : loan.customer;

  const payments = (paymentsRaw ?? []).map((p) => {
    const inst = Array.isArray(p.installment) ? p.installment[0] : p.installment;
    return {
      id: p.id,
      payment_date: p.payment_date,
      amount: p.amount,
      payment_method: p.payment_method,
      installmentNumber: inst?.number ?? 0,
    };
  });

  return (
    <LoanDetail
      loan={loan}
      customer={customer}
      installments={installments ?? []}
      payments={payments}
    />
  );
}
