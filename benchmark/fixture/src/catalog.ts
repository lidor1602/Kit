import { parseMoney, type Cents } from './money.ts';

export type Product = { sku: string; name: string; price: Cents };

/** Splits one CSV line on commas that are outside double quotes, and unquotes each field. */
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

/**
 * Reads the shop's price list export: a "sku,name,price" header, then one product per line.
 * Prices may be quoted ("1,299.00"). Blank lines are skipped; a malformed line throws, naming its line number.
 */
export function importPriceList(csv: string): Product[] {
  const lines = csv.split(/\r?\n/);
  const products: Product[] = [];
  lines.forEach((line, index) => {
    if (index === 0 || line.trim() === '') return;
    const [sku, name, price] = splitCsvLine(line);
    if (!sku || !name || !price) {
      throw new Error(`Price list line ${index + 1}: expected sku,name,price`);
    }
    products.push({ sku, name, price: parseMoney(price) });
  });
  return products;
}

export function findProduct(catalog: readonly Product[], sku: string): Product | undefined {
  return catalog.find((product) => product.sku === sku);
}
