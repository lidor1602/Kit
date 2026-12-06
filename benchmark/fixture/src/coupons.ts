import { parseMoney, type Cents } from './money.ts';

export type Coupon = { code: string; percentOff: number; minSpend: Cents };

type RawCoupon = { code?: unknown; percentOff?: unknown; minSpend?: unknown };

/**
 * Reads the coupon config: a JSON array of {"code", "percentOff", "minSpend"}, where minSpend is a
 * money string such as "50.00". Codes are matched case-insensitively, so they are stored upper-case.
 */
export function parseCoupons(json: string): Coupon[] {
  const raw: unknown = JSON.parse(json);
  if (!Array.isArray(raw)) throw new Error('Coupon config must be a JSON array');
  return raw.map((entry: RawCoupon, index) => {
    const { code, percentOff, minSpend } = entry;
    if (typeof code !== 'string' || code.trim() === '') {
      throw new Error(`Coupon ${index + 1}: missing code`);
    }
    if (typeof percentOff !== 'number' || percentOff <= 0 || percentOff > 100) {
      throw new Error(`Coupon ${code}: percentOff must be a number from 1 to 100`);
    }
    return {
      code: code.trim().toUpperCase(),
      percentOff,
      minSpend: typeof minSpend === 'string' ? parseMoney(minSpend) : 0,
    };
  });
}

export function findCoupon(coupons: readonly Coupon[], code: string): Coupon | undefined {
  const wanted = code.trim().toUpperCase();
  return coupons.find((coupon) => coupon.code === wanted);
}
