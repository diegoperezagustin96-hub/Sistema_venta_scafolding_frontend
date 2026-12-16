import type { Payment, Product, Unit } from './api';

export const units: Unit[] = ['Unit', 'Kilogram', 'Gram'];
export const unitLabels: Record<Unit, string> = { Unit: 'Unidad', Kilogram: 'Kilo', Gram: 'Gramo' };
export const unitShort: Record<Unit, string> = { Unit: 'u.', Kilogram: 'kg', Gram: 'g' };
export const paymentLabels: Record<Payment, string> = { Cash: 'Efectivo', Transfer: 'Transferencia' };
const currency = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });
const preciseCurrency = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 6 });
const quantityFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 3 });
const dateTimeFormat = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Argentina/Buenos_Aires',
});

export const money = (value: number) => currency.format(value);
export const rate = (value: number) => preciseCurrency.format(value);
export const quantity = (value: number) => quantityFormat.format(value);
export const dateTime = (value: string) => dateTimeFormat.format(new Date(value));

export function searchKey(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('es-AR');
}

export function priceFor(product: Product, unit: Unit): number | null {
  switch (unit) {
    case 'Unit': return product.unitPrice;
    case 'Kilogram': return product.kilogramPrice;
    case 'Gram': return product.gramPrice;
  }
}

export function decimalInput(value: string, scale: number): number | null {
  const trimmed = value.trim();
  const pattern = scale === 0 ? /^\d+$/ : new RegExp(`^\\d+(?:[.,]\\d{1,${scale}})?$`);
  if (!pattern.test(trimmed)) return null;
  const number = Number(trimmed.replace(',', '.'));
  return Number.isFinite(number) ? number : null;
}

// Se opera con enteros escalados para replicar el redondeo del servidor por renglón.
export function lineCents(price: number, quantityValue: number): bigint {
  const micros = BigInt(Math.round(price * 1_000_000));
  const thousandths = BigInt(Math.round(quantityValue * 1_000));
  return (micros * thousandths + 5_000_000n) / 10_000_000n;
}
