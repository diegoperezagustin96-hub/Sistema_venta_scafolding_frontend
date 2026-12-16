import { Component, computed, input, output, signal } from '@angular/core';
import { Product } from '../core/api';
import { searchKey } from '../core/format';

@Component({
  selector: 'app-product-picker',
  host: { class: 'product-picker' },
  template: `
    <label for="product-search">Producto</label>
    <input #searchInput type="search" id="product-search" role="combobox" autocomplete="off" aria-autocomplete="list"
      aria-controls="product-options" [attr.aria-expanded]="open()" [attr.aria-activedescendant]="activeId()"
      placeholder="Buscar en el catálogo" [disabled]="disabled()" [value]="query()"
      (focus)="show()" (blur)="open.set(false)" (input)="search(searchInput.value)" (keydown)="key($event)" />
    @if (open()) {
      <ul id="product-options" role="listbox" class="picker-options" aria-label="Productos">
        @for (product of matches(); track product.id; let index = $index) {
          <li role="option" [id]="'product-option-' + product.id" [attr.aria-selected]="index === active()"
            [class.highlight]="index === active()" (pointerdown)="$event.preventDefault()" (click)="choose(product)">{{ product.name }}</li>
        } @empty {
          <li role="option" aria-disabled="true">No encontramos productos.</li>
        }
      </ul>
    }
  `,
})
export class ProductPicker {
  readonly products = input.required<Product[]>();
  readonly disabled = input(false);
  readonly selected = output<Product | null>();
  protected readonly query = signal('');
  protected readonly open = signal(false);
  protected readonly active = signal(-1);
  protected readonly matches = computed(() => {
    const term = searchKey(this.query().trim());
    return this.products().filter(product => searchKey(product.name).includes(term));
  });
  protected readonly activeId = computed(() => {
    const active = this.matches()[this.active()];
    return this.open() && active ? 'product-option-' + active.id : null;
  });

  protected show() {
    this.open.set(true);
    this.active.set(-1);
  }

  protected search(value: string) {
    this.query.set(value);
    this.selected.emit(null);
    this.show();
  }

  protected key(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      this.open.set(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.open()) this.show();
      const count = this.matches().length;
      if (count === 0) return;
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const current = this.active();
      const next = current < 0 ? (direction === 1 ? 0 : count - 1) : (current + direction + count) % count;
      this.active.set(next);
      document.getElementById('product-option-' + this.matches()[next].id)?.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (event.key === 'Enter') {
      if (this.open()) {
        event.preventDefault();
        const product = this.matches()[this.active()] ?? this.matches()[0];
        if (product) this.choose(product);
      }
    }
  }

  protected choose(product: Product) {
    this.query.set(product.name);
    this.selected.emit(product);
    this.open.set(false);
  }
}
