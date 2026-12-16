import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export type Unit = 'Unit' | 'Kilogram' | 'Gram';
export type Payment = 'Cash' | 'Transfer';

export interface ProductInput {
  name: string;
  unitPrice: number | null;
  kilogramPrice: number | null;
  gramPrice: number | null;
  active: boolean;
}

export interface Product extends ProductInput { id: number; }
export interface LineInput { productId: number; unit: Unit; quantity: number; price: number; }
export interface SaleInput { shiftId: number; requestId: string; paymentMethod: Payment; lines: LineInput[]; }
export interface SaleLine extends LineInput { productName: string; subtotal: number; }
export interface Sale {
  id: number; shiftId: number; soldAt: string; soldBy: string; paymentMethod: Payment; total: number; lines: SaleLine[];
}
export interface Totals { saleCount: number; cash: number; transfer: number; total: number; }
export interface Shift {
  id: number; openedAt: string; openedBy: string; openingCash: number; closedAt: string | null;
  closedBy: string | null; countedCash: number | null; totals: Totals; expectedCash: number; difference: number | null;
}
export interface SoldProduct { productId: number; productName: string; unit: Unit; quantity: number; total: number; }
export interface Breakdown { totals: Totals; products: SoldProduct[]; sales: Sale[]; }
export interface ShiftReport { shift: Shift; details: Breakdown; }
export interface DailyReport { date: string; details: Breakdown; shifts: Shift[]; }

@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);
  products(includeInactive = false) {
    return firstValueFrom(this.http.get<Product[]>('/api/products', { params: { includeInactive } }));
  }
  saveProduct(input: ProductInput, id?: number) {
    return firstValueFrom(id
      ? this.http.put<Product>(`/api/products/${id}`, input)
      : this.http.post<Product>('/api/products', input));
  }
  archiveProduct(id: number) {
    return firstValueFrom(this.http.delete<void>(`/api/products/${id}`));
  }
  activeShift() { return firstValueFrom(this.http.get<Shift | null>('/api/register/active')); }
  openShift(openingCash: number) {
    return firstValueFrom(this.http.post<Shift>('/api/register/open', { openingCash }));
  }
  shift(id: number) { return firstValueFrom(this.http.get<ShiftReport>(`/api/register/${id}`)); }
  closeShift(id: number, countedCash: number, expectedSaleCount: number) {
    return firstValueFrom(this.http.post<ShiftReport>(`/api/register/${id}/close`, { countedCash, expectedSaleCount }));
  }
  recordSale(sale: SaleInput) { return firstValueFrom(this.http.post<Sale>('/api/sales', sale)); }
  daily(date?: string) {
    return firstValueFrom(this.http.get<DailyReport>('/api/sales/daily', { params: date ? { date } : {} }));
  }
}

export function errorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse)) return 'Ocurrió un error inesperado.';
  const errors = error.error?.errors as Record<string, string[]> | undefined;
  if (errors) return [...new Set(Object.values(errors).flat())].join(' ');
  if (typeof error.error?.detail === 'string') return error.error.detail;
  switch (error.status) {
    case 0: return 'No pudimos conectar con el servidor. Revisá tu conexión y volvé a intentarlo.';
    case 401: return 'La sesión venció. Volvé a ingresar.';
    case 403: return 'Tu usuario no tiene permiso para esta operación.';
    case 404: return 'No encontramos la información solicitada.';
    case 429: return 'Hubo demasiados intentos. Esperá un minuto y volvé a intentar.';
    default: return 'No se pudo completar la operación. Volvé a intentarlo.';
  }
}
