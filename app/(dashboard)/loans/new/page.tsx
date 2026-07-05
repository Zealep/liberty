import { createClient } from "@/lib/supabase/server";
import { LoanForm } from "@/components/loans/loan-form";

export default async function NewLoanPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("customers")
    .select("*")
    .eq("state", "ACTIVE")
    .order("first_name", { ascending: true });

  return <LoanForm customers={data ?? []} />;
}
