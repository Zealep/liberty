import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { CollectionsClient, type OverdueRow } from "@/components/loans/collections-client";
import { todayISO, daysBetween, isActiveStatus } from "@/lib/loan-metrics";
import type { LoanStatus } from "@/types/db";

export default async function CollectionsPage() {
  await connection();
  const supabase = await createClient();
  const today = todayISO();

  const { data } = await supabase
    .from("installments")
    .select(
      "id, number, due_date, amount, status, loan:loans!inner(id, status, customer:customers(first_name, last_name, phone))"
    )
    .neq("status", "PAID")
    .lt("due_date", today)
    .order("due_date", { ascending: true });

  const rows: OverdueRow[] = (data ?? [])
    .map((i) => {
      const loan = Array.isArray(i.loan) ? i.loan[0] : i.loan;
      const customer = loan
        ? Array.isArray(loan.customer)
          ? loan.customer[0]
          : loan.customer
        : null;
      return {
        installmentId: i.id,
        loanId: loan?.id ?? 0,
        loanStatus: (loan?.status ?? "ACTIVE") as LoanStatus,
        number: i.number,
        dueDate: i.due_date,
        amount: Number(i.amount),
        overdueDays: daysBetween(today, i.due_date),
        customerName: customer
          ? `${customer.first_name} ${customer.last_name}`
          : "—",
        phone: customer?.phone ?? null,
      };
    })
    .filter((r) => isActiveStatus(r.loanStatus));

  return <CollectionsClient rows={rows} />;
}
