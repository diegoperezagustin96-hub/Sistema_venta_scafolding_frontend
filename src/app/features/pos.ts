import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, LineInput, Payment, Product, SaleInput, Shift, Unit, errorMessage } from '../core/api';
import { decimalInput, lineCents, money, priceFor, quantity, rate, unitLabels, unitShort, units } from '../core/format';
import { ProductPicker } from '../shared/product-picker';

interface CartLine extends LineInput { key: number; name: string; cents: bigint; available: boolean; }

@Component({
  imports: [FormsModule, RouterLink, ProductPicker],
  templateUrl: './pos.html',
})
export class Pos {
  private readonly api = inject(Api);
  private lineKey = 0;
  protected readonly products = signal<Product[]>([]);
  protected readonly shift = signal<Shift | null>(null);
  protected readonly product = signal<Product | null>(null);
  protected readonly unit = signal<Unit | ''>('');
  protected readonly quantityInput = signal('1');
  protected readonly payment = signal<Payment>('Cash');
  protected readonly cart = signal<CartLine[]>([]);
  protected readonly pending = signal<SaleInput | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected readonly busy = signal(false);
  protected readonly money = money;
  protected readonly lineMoney = (cents: bigint) => money(Number(cents) / 100);
  protected readonly rate = rate;
  protected readonly quantity = quantity;
  protected readonly unitLabels = unitLabels;
  protected readonly unitShort = unitShort;
  protected readonly unitOptions = computed(() => {
    const product = this.product();
    return product ? units.filter(unit => priceFor(product, unit) !== null) : [];
  });
  protected readonly selectedUnitLabel = computed(() => {
    const unit = this.unit();
    return unit ? unitShort[unit] : '';
  });
  protected readonly selectedPrice = computed(() => {
    const product = this.product();
    const unit = this.unit();
    return product && unit ? priceFor(product, unit) : null;
  });
  protected readonly total = computed(() => Number(this.cart().reduce((sum, line) => sum + line.cents, 0n)) / 100);
  protected readonly unavailable = computed(() => this.cart().some(line => !line.available));

  constructor() { void this.refresh(); }

  protected async refresh() {
    this.loading.set(true);
    this.loadError.set('');
    try {
      const [shift, products] = await Promise.all([this.api.activeShift(), this.api.products()]);
      this.shift.set(shift);
      this.products.set(products);
      if (this.cart().length) this.refreshCart(products);
      const currentProduct = this.product();
      if (currentProduct) this.selectProduct(products.find(product => product.id === currentProduct.id) ?? null);
    } catch (error) {
      this.loadError.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected selectProduct(product: Product | null) {
    this.product.set(product);
    if (!this.unitOptions().some(unit => unit === this.unit())) this.unit.set(this.unitOptions()[0] ?? '');
  }

  protected add() {
    const product = this.product();
    const unit = this.unit();
    const price = this.selectedPrice();
    const qty = decimalInput(this.quantityInput(), unit === 'Kilogram' ? 3 : 0);
    this.error.set('');
    this.success.set('');
    if (!product || !unit || price === null) {
      this.error.set('Elegí un producto y una unidad disponibles.');
      return;
    }
    if (qty === null || qty <= 0 || qty > 999_999.999) {
      this.error.set('Ingresá una cantidad válida. Los kilos admiten hasta 3 decimales.');
      return;
    }
    const cents = lineCents(price, qty);
    if (cents < 1n || this.cart().length >= 100 || this.total() + Number(cents) / 100 > 999_999_999_999.99) {
      this.error.set('Revisá el importe. Cada renglón debe sumar al menos $ 0,01 y la venta admite hasta 100 renglones.');
      return;
    }
    this.cart.update(lines => [...lines, { key: ++this.lineKey, productId: product.id, name: product.name,
      unit, quantity: qty, price, cents, available: true }]);
    this.quantityInput.set('1');
  }

  protected remove(key: number) {
    this.cart.update(lines => lines.filter(line => line.key !== key));
    this.error.set('');
  }

  protected async record() {
    if (this.busy()) return;
    const shift = this.shift();
    let input = this.pending();
    if (!input) {
      if (!shift || !this.cart().length || this.unavailable() || this.loadError()) return;
      input = { shiftId: shift.id, requestId: crypto.randomUUID(), paymentMethod: this.payment(),
        lines: this.cart().map(({ productId, unit, quantity, price }) => ({ productId, unit, quantity, price })) };
      this.pending.set(input);
    }
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    try {
      const sale = await this.api.recordSale(input);
      this.pending.set(null);
      this.cart.set([]);
      this.success.set(`Venta #${sale.id} registrada por ${money(sale.total)}.`);
      await this.refresh();
    } catch (error) {
      this.error.set(errorMessage(error));
      if (error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500 && error.status !== 408) {
        this.pending.set(null);
        if (error.status === 409) await this.refresh();
      }
    } finally {
      this.busy.set(false);
    }
  }

  private refreshCart(products: Product[]) {
    const byId = new Map(products.map(product => [product.id, product]));
    this.cart.update(lines => lines.map(line => {
      const product = byId.get(line.productId);
      const price = product ? priceFor(product, line.unit) : null;
      if (!product || price === null) return { ...line, available: false };
      const cents = lineCents(price, line.quantity);
      return { ...line, name: product.name, price, cents, available: cents > 0n };
    }));
  }
}
