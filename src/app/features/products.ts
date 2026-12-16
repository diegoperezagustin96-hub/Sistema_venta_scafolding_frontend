import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Api, Product, ProductInput, errorMessage } from '../core/api';
import { decimalInput, rate, searchKey } from '../core/format';

const editablePrice = (price: number | null) => price === null ? '' : String(price).replace('.', ',');

@Component({
  imports: [FormsModule, ReactiveFormsModule],
  templateUrl: './products.html',
})
export class Products {
  private readonly api = inject(Api);
  protected readonly products = signal<Product[]>([]);
  protected readonly query = signal('');
  protected readonly editing = signal<Product | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly loadError = signal('');
  protected readonly success = signal('');
  protected readonly rate = (value: number | null) => value === null ? '—' : rate(value);
  protected readonly matches = computed(() => {
    const query = searchKey(this.query().trim());
    return this.products().filter(product => searchKey(product.name).includes(query));
  });
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] }),
    unit: new FormControl('', { nonNullable: true }),
    kilo: new FormControl('', { nonNullable: true }),
    gram: new FormControl('', { nonNullable: true }),
  });

  constructor() { void this.load(); }

  protected async load() {
    this.loading.set(true);
    this.loadError.set('');
    try {
      this.products.set(await this.api.products(true));
    } catch (error) {
      this.loadError.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected edit(product: Product | null) {
    this.editing.set(product);
    this.error.set('');
    this.success.set('');
    this.form.reset(product ? { name: product.name, unit: editablePrice(product.unitPrice),
      kilo: editablePrice(product.kilogramPrice), gram: editablePrice(product.gramPrice) } : undefined);
    requestAnimationFrame(() => document.getElementById('product-name')?.focus());
  }

  protected async save() {
    if (this.busy() || this.form.invalid) return;
    const { name, unit, kilo, gram } = this.form.getRawValue();
    const prices = [decimalInput(unit, 2), decimalInput(kilo, 2), decimalInput(gram, 6)];
    const invalidPrice = [unit, kilo, gram].some((raw, index) => {
      const price = prices[index];
      return raw.trim() !== '' && (price === null || price <= 0 || price > 999_999_999.999999);
    });
    this.error.set('');
    this.success.set('');
    if (!name.trim() || invalidPrice || prices.every(price => price === null)) {
      this.error.set('Completá el nombre y al menos un precio mayor a cero. Usá hasta 2 decimales por unidad o kilo y 6 por gramo.');
      return;
    }

    const product = this.editing();
    const input: ProductInput = {
      name: name.trim(), unitPrice: prices[0], kilogramPrice: prices[1], gramPrice: prices[2], active: product?.active ?? true,
    };
    this.busy.set(true);
    try {
      await this.api.saveProduct(input, product?.id);
      this.editing.set(null);
      this.form.reset();
      this.success.set(product ? 'Producto actualizado.' : 'Producto agregado.');
      await this.load();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async toggle(product: Product) {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    try {
      if (product.active) await this.api.archiveProduct(product.id);
      else await this.api.saveProduct({ name: product.name, unitPrice: product.unitPrice,
        kilogramPrice: product.kilogramPrice, gramPrice: product.gramPrice, active: true }, product.id);
      if (this.editing()?.id === product.id) this.edit(null);
      this.success.set(product.active ? 'Producto dado de baja.' : 'Producto reactivado.');
      await this.load();
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
