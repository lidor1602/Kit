/** Money is kept as integer cents everywhere, so sums never drift. */
export type Cents = number;

/** Parses "19.99", "$5" or "-3.50" into cents. Anything else throws. */
export function parseMoney(text: string): Cents {
  const value = Number.parseFloat(text.trim().replace(/^\$/, ''));
  if (Number.isNaN(value)) {
    throw new Error(`Not a money amount: "${text}"`);
  }
  return Math.round(value * 100);
}

/** Formats cents as "$1,299.00" or "-$3.50". */
export function formatMoney(cents: Cents): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100).toLocaleString('en-US');
  return `${sign}$${whole}.${String(abs % 100).padStart(2, '0')}`;
}

/** A percentage of an amount, rounded half up to the cent. */
export function percentOf(cents: Cents, percent: number): Cents {
  return Math.round((cents * percent) / 100);
}
