"use client";

import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import {
  customerSchema,
  type CustomerFormValues,
  type CustomerFormInput,
} from "@/lib/validations";
import { createCustomer, updateCustomer } from "@/actions/customers";
import type { Customer } from "@/types/db";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const EMPTY: CustomerFormInput = {
  firstName: "",
  lastName: "",
  documentNumber: "",
  email: "",
  phone: "",
  state: "ACTIVE",
};

export function CustomerDialog({
  open,
  onOpenChange,
  customer,
  onSaved,
  showState = true,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: Customer | null;
  onSaved?: (id?: number) => void;
  showState?: boolean;
}) {
  const isEdit = !!customer;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CustomerFormInput, unknown, CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: EMPTY,
  });

  useEffect(() => {
    if (open) {
      reset(
        customer
          ? {
              firstName: customer.first_name,
              lastName: customer.last_name,
              documentNumber: customer.document_number,
              email: customer.email ?? "",
              phone: customer.phone ?? "",
              state: customer.state,
            }
          : EMPTY
      );
    }
  }, [open, customer, reset]);

  async function onSubmit(values: CustomerFormValues) {
    if (isEdit) {
      const res = await updateCustomer(customer!.id, values);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Cliente actualizado");
      onOpenChange(false);
      onSaved?.(customer!.id);
    } else {
      const res = await createCustomer(values);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Cliente creado");
      onOpenChange(false);
      onSaved?.(res.data.id);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar cliente" : "Nuevo cliente"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Actualiza los datos del cliente."
              : "Registra un nuevo cliente."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Nombres" error={errors.firstName?.message}>
              <Input {...register("firstName")} placeholder="Juan" />
            </Field>
            <Field label="Apellidos" error={errors.lastName?.message}>
              <Input {...register("lastName")} placeholder="Pérez" />
            </Field>
          </div>

          <Field label="Número de documento" error={errors.documentNumber?.message}>
            <Input {...register("documentNumber")} placeholder="12345678" />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Email" error={errors.email?.message}>
              <Input {...register("email")} type="email" placeholder="correo@ejemplo.com" />
            </Field>
            <Field label="Teléfono" error={errors.phone?.message}>
              <Input {...register("phone")} placeholder="999888777" />
            </Field>
          </div>

          {showState && (
            <Field label="Estado" error={errors.state?.message}>
              <Controller
                control={control}
                name="state"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Activo</SelectItem>
                      <SelectItem value="INACTIVE">Inactivo</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          )}

          <div className="mt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isEdit ? "Guardar" : "Crear"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
