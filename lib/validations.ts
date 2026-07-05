import { z } from "zod";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const optionalEmail = z
  .string()
  .trim()
  .optional()
  .refine((v) => !v || emailRegex.test(v), { message: "Email no válido" });

// ───────────────────────── Cliente ─────────────────────────
export const customerSchema = z.object({
  firstName: z.string().trim().min(1, "El nombre es obligatorio"),
  lastName: z.string().trim().min(1, "El apellido es obligatorio"),
  documentNumber: z.string().trim().min(1, "El documento es obligatorio"),
  email: optionalEmail,
  phone: z.string().trim().optional(),
  state: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
});

export type CustomerFormValues = z.output<typeof customerSchema>;
export type CustomerFormInput = z.input<typeof customerSchema>;

// ───────────────────────── Préstamo ─────────────────────────
export const loanSchema = z
  .object({
    customerId: z.coerce.number().int().positive("Selecciona un cliente"),
    principal: z.coerce.number().positive("El monto debe ser mayor a 0"),
    monthlyInterestRate: z.coerce
      .number()
      .min(0, "La tasa no puede ser negativa"),
    termMonths: z.coerce.number().int().min(1, "El plazo mínimo es 1 mes"),
    interestType: z.enum(["SIMPLE", "FRENCH"]),
    isShortTerm: z.boolean().default(false),
    shortTermEndDate: z.string().optional().or(z.literal("")),
    disbursementDate: z.string().min(1, "La fecha de desembolso es obligatoria"),
  })
  .refine((v) => !v.isShortTerm || !!v.shortTermEndDate, {
    message: "Indica la fecha fin para préstamos de corto plazo",
    path: ["shortTermEndDate"],
  });

export type LoanFormValues = z.output<typeof loanSchema>;
export type LoanFormInput = z.input<typeof loanSchema>;

// ───────────────────────── Pago ─────────────────────────
export const paymentSchema = z.object({
  installmentId: z.coerce.number().int().positive(),
  amount: z.coerce.number().positive("El monto debe ser mayor a 0"),
  paymentMethod: z.string().min(1, "Selecciona un método de pago"),
  paymentDate: z.string().min(1, "La fecha de pago es obligatoria"),
  referenceNumber: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export type PaymentFormValues = z.output<typeof paymentSchema>;
export type PaymentFormInput = z.input<typeof paymentSchema>;
