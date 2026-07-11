import { createClient } from "@/lib/supabase/server";
import { LoansClient, type LoanRow } from "@/components/loans/loans-client";
import { computeLoanMetrics, type MetricInstallment } from "@/lib/loan-metrics";

export default async function LoansPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("loans")
    .select(
      "id, principal, monthly_interest_rate, term_months, interest_type, is_short_term, status, disbursement_date, send_notification, customer:customers(id, first_name, last_name), installments(due_date, amount, interest, status)"
    )
    .order("id", { ascending: false });

  const loans: LoanRow[] = (data ?? []).map((l) => {
    const installments = (l.installments ?? []) as MetricInstallment[];
    return {
      id: l.id,
      principal: l.principal,
      monthly_interest_rate: l.monthly_interest_rate,
      term_months: l.term_months,
      interest_type: l.interest_type,
      is_short_term: l.is_short_term,
      status: l.status,
      disbursement_date: l.disbursement_date,
      send_notification: l.send_notification,
      customer: Array.isArray(l.customer)
        ? (l.customer[0] ?? null)
        : l.customer,
      metrics: computeLoanMetrics(installments),
    };
  }) as LoanRow[];

  return <LoansClient loans={loans} />;
}
