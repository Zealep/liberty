import { createClient } from "@/lib/supabase/server";
import { LoansClient, type LoanRow } from "@/components/loans/loans-client";

export default async function LoansPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("loans")
    .select(
      "id, principal, monthly_interest_rate, term_months, interest_type, is_short_term, status, disbursement_date, send_notification, customer:customers(id, first_name, last_name)"
    )
    .order("id", { ascending: false });

  const loans: LoanRow[] = (data ?? []).map((l) => ({
    ...l,
    customer: Array.isArray(l.customer) ? (l.customer[0] ?? null) : l.customer,
  })) as LoanRow[];

  return <LoansClient loans={loans} />;
}
