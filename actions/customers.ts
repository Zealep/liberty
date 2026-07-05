"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { customerSchema, type CustomerFormValues } from "@/lib/validations";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function createCustomer(
  values: CustomerFormValues
): Promise<ActionResult<{ id: number }>> {
  const parsed = customerSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const supabase = await createClient();
  const { firstName, lastName, documentNumber, email, phone, state } = parsed.data;

  const { data, error } = await supabase
    .from("customers")
    .insert({
      first_name: firstName,
      last_name: lastName,
      document_number: documentNumber,
      email: email || null,
      phone: phone || null,
      state,
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };

  revalidatePath("/customers");
  revalidatePath("/loans/new");
  return { ok: true, data: { id: data.id } };
}

export async function updateCustomer(
  id: number,
  values: CustomerFormValues
): Promise<ActionResult> {
  const parsed = customerSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const supabase = await createClient();
  const { firstName, lastName, documentNumber, email, phone, state } = parsed.data;

  const { error } = await supabase
    .from("customers")
    .update({
      first_name: firstName,
      last_name: lastName,
      document_number: documentNumber,
      email: email || null,
      phone: phone || null,
      state,
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/customers");
  return { ok: true, data: undefined };
}

/** Borrado lógico: marca el cliente como INACTIVE (igual que el backend original). */
export async function deleteCustomer(id: number): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update({ state: "INACTIVE" })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/customers");
  return { ok: true, data: undefined };
}
