import Decimal from "decimal.js";

// Réplica del comportamiento BigDecimal ... RoundingMode.HALF_UP de Java.
Decimal.set({ rounding: Decimal.ROUND_HALF_UP, precision: 40 });

export { Decimal };

/** Redondea a `dp` decimales con HALF_UP (como BigDecimal.setScale). */
export function round(value: Decimal.Value, dp = 2): Decimal {
  return new Decimal(value).toDecimalPlaces(dp, Decimal.ROUND_HALF_UP);
}

/** Convierte a número con 2 decimales (para columnas numeric(14,2)). */
export function toMoney(value: Decimal.Value): number {
  return round(value, 2).toNumber();
}
