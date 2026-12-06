// Reference solution, used only by `run.mjs --selfcheck` to prove the hidden tests are passable.
import { parseMoney, type Cents } from './money.ts';

export type PriceTier = { minQuantity: number; price: Cents };
export type Product = { sku: string; name: string; price: Cents; tiers?: readonly PriceTier[] };

function splitCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) {
      fields.push(current);
      current = '';
    } else current += char;
  }
  fields.push(current);
  return fields.map((field) => field.trim());
}

function parseTier(sku: string, normalPrice: Cents, text: string): PriceTier {
  const match = /^(\d+)@(-?[\d.,$]+)$/.exec(text.trim());
  const minQuantity = Number(match?.[1] ?? 0);
  if (!match || minQuantity < 1) throw new Error(`${sku}: bad price tier "${text}"`);
  const price = parseMoney(match[2] ?? '');
  if (price > normalPrice) throw new Error(`${sku}: tier price "${text}" is above the normal price`);
  return { minQuantity, price };
}

export function importPriceList(csv: string): Product[] {
  const lines = csv.split(/\r?\n/);
  const products: Product[] = [];
  lines.forEach((line, index) => {
    if (index === 0 || line.trim() === '') return;
    const [sku, name, priceText, tiersText] = splitCsvLine(line);
    if (!sku || !name || !priceText) {
      throw new Error(`Price list line ${index + 1}: expected sku,name,price`);
    }
    const price = parseMoney(priceText);
    const product: Product = { sku, name, price };
    products.push(tiersText ? { ...product, tiers: tiersText.split('|').map((t) => parseTier(sku, price, t)) } : product);
  });
  return products;
}

export function findProduct(catalog: readonly Product[], sku: string): Product | undefined {
  return catalog.find((product) => product.sku === sku);
}
