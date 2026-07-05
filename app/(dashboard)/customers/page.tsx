import { createClient } from "@/lib/supabase/server";
import { CustomersClient } from "@/components/customers/customers-client";

export default async function CustomersPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("customers")
    .select("*")
    .eq("state", "ACTIVE")
    .order("id", { ascending: false });

  return <CustomersClient customers={data ?? []} />;
}
