/** Money is kept as integer cents everywhere, so sums never drift. */
export type Cents = number;

const AMOUNT = /^-?\d+(\.\d{1,2})?$/;

/** Parses "19.99", "$5", "1,299.00" or "-3.50" into cents. Anything else throws. */
export function parseMoney(text: string): Cents {
  const cleaned = text.trim().replace(/^\$/, '').replace(/,/g, '');
  if (!AMOUNT.test(cleaned)) {
    throw new Error(`Not a money amount: "${text}"`);
  }
  const negative = cleaned.startsWith('-');
  const [whole, fraction = ''] = cleaned.replace('-', '').split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return negative ? -cents : cents;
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
