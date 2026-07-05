import { addMonths, format, parseISO } from "date-fns";
import { Decimal, round, toMoney } from "@/lib/money";
import type { InterestType } from "@/types/db";

export interface AmortizationInput {
  principal: number;
  monthlyInterestRate: number; // en porcentaje, p. ej. 2.5 = 2.5%
  termMonths: number;
  interestType: InterestType;
  disbursementDate: string; // ISO yyyy-MM-dd
}

export interface ScheduledInstallment {
  number: number;
  dueDate: string; // ISO yyyy-MM-dd
  amount: number;
  interest: number;
  principalPart: number;
  remainingBalance: number;
}

/**
 * Genera la tabla de amortización. Port fiel de InstallmentServiceImpl.java
 * (interés simple y sistema francés), preservando escalas y redondeos HALF_UP.
 */
export function generateInstallments(
  loan: AmortizationInput
): ScheduledInstallment[] {
  return loan.interestType === "SIMPLE"
    ? generateSimple(loan)
    : generateFrench(loan);
}

function dueDate(disbursement: string, monthsAhead: number): string {
  return format(addMonths(parseISO(disbursement), monthsAhead), "yyyy-MM-dd");
}

/**
 * Interés simple: Total = Principal + (Principal * tasa * tiempo).
 * Interés fijo cada mes; cuota fija; capital variable.
 */
function generateSimple(loan: AmortizationInput): ScheduledInstallment[] {
  const principal = new Decimal(loan.principal);
  const monthlyRate = round(
    new Decimal(loan.monthlyInterestRate).div(100),
    6
  );

  const totalInterest = principal.times(monthlyRate).times(loan.termMonths);
  const totalPayable = principal.plus(totalInterest);
  const installmentAmount = round(totalPayable.div(loan.termMonths), 2);

  // Interés fijo mensual
  const interest = round(principal.times(monthlyRate), 2);

  const result: ScheduledInstallment[] = [];
  let remaining = principal;

  for (let i = 1; i <= loan.termMonths; i++) {
    const principalPart = installmentAmount.minus(interest);
    remaining = remaining.minus(principalPart);

    result.push({
      number: i,
      dueDate: dueDate(loan.disbursementDate, i),
      amount: toMoney(installmentAmount),
      interest: toMoney(interest),
      principalPart: toMoney(principalPart),
      remainingBalance:
        i === loan.termMonths ? 0 : toMoney(Decimal.max(remaining, 0)),
    });
  }

  return result;
}

/**
 * Sistema francés (cuota fija): cuota = P * [ i*(1+i)^n ] / [ (1+i)^n - 1 ].
 * Cuota constante; interés decreciente; capital creciente.
 */
function generateFrench(loan: AmortizationInput): ScheduledInstallment[] {
  const n = loan.termMonths;
  const P = new Decimal(loan.principal);
  const i = round(new Decimal(loan.monthlyInterestRate).div(100), 10);

  // Fórmula de la cuota usando aritmética de punto flotante (igual que Java).
  const principal = P.toNumber();
  const rate = i.toNumber();
  const pow = Math.pow(1 + rate, n);
  const installmentValue = (principal * (rate * pow)) / (pow - 1);
  const fixedInstallment = round(new Decimal(installmentValue), 2);

  const result: ScheduledInstallment[] = [];
  let remaining = round(P, 10);

  for (let k = 1; k <= n; k++) {
    const interest = round(remaining.times(i), 2);
    let principalPart = fixedInstallment.minus(interest);

    // Ajustar la última cuota para cuadrar el saldo a cero.
    if (k === n) {
      principalPart = remaining;
    }

    remaining = round(remaining.minus(principalPart), 10);

    result.push({
      number: k,
      dueDate: dueDate(loan.disbursementDate, k),
      amount: toMoney(fixedInstallment),
      interest: toMoney(interest),
      principalPart: toMoney(principalPart),
      remainingBalance: toMoney(Decimal.max(remaining, 0)),
    });
  }

  return result;
}

/** Totales para las tarjetas de resumen de la simulación. */
export function summarize(installments: ScheduledInstallment[], principal: number) {
  const totalAmount = installments.reduce((s, i) => s + i.amount, 0);
  const totalInterest = installments.reduce((s, i) => s + i.interest, 0);
  return {
    totalAmount: round(totalAmount, 2).toNumber(),
    totalInterest: round(totalInterest, 2).toNumber(),
    principal,
    profit: round(totalInterest, 2).toNumber(),
  };
}
