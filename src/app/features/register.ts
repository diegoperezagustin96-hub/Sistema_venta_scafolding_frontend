import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Api, ShiftReport, errorMessage } from '../core/api';
import { dateTime, decimalInput, money } from '../core/format';
import { SalesDetails } from '../shared/sales-details';

@Component({
  imports: [FormsModule, RouterLink],
  template: `
    <header class="page-heading"><div><h1>Abrir caja</h1><p class="muted">Indicá el efectivo disponible para iniciar el turno.</p></div></header>
    <section class="panel narrow">
      <form class="stack" (ngSubmit)="open()">
        <label>Efectivo inicial ($)<input name="openingCash" inputmode="decimal" [(ngModel)]="amount" required /></label>
        @if (error()) { <p role="alert" class="notice error">{{ error() }}</p> }
        <div class="page-actions"><button class="button primary" [disabled]="busy()" type="submit">{{ busy() ? 'Abriendo…' : 'Confirmar apertura' }}</button><a class="button ghost" routerLink="/">Volver a Inicio</a></div>
      </form>
    </section>
  `,
})
export class OpenRegister {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly amount = signal('0');
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  protected async open() {
    if (this.busy()) return;
    this.error.set('');
    const amount = decimalInput(this.amount(), 2);
    if (amount === null || amount > 999_999_999_999.99) {
      this.error.set('Ingresá un importe no negativo con hasta 2 decimales.');
      return;
    }
    this.busy.set(true);
    try {
      await this.api.openShift(amount);
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}

@Component({
  imports: [FormsModule, RouterLink, SalesDetails],
  templateUrl: './register.html',
})
export class Register {
  private readonly api = inject(Api);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  protected readonly report = signal<ShiftReport | null>(null);
  protected readonly amount = signal('');
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly loadError = signal('');
  protected readonly money = money;
  protected readonly dateTime = dateTime;
  protected readonly counted = computed(() => decimalInput(this.amount(), 2));
  protected readonly difference = computed(() => {
    const counted = this.counted();
    const data = this.report();
    return counted === null || !data ? null
      : (Math.round(counted * 100) - Math.round(data.shift.expectedCash * 100)) / 100;
  });

  constructor() { void this.load(); }

  protected async load() {
    this.loading.set(true);
    this.loadError.set('');
    try {
      this.report.set(await this.api.shift(this.id));
    } catch (error) {
      this.loadError.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected async close() {
    const report = this.report();
    if (!report || report.shift.closedAt || this.busy() || this.loading()) return;
    this.error.set('');
    const amount = this.counted();
    if (amount === null || amount > 999_999_999_999.99) {
      this.error.set('Ingresá el efectivo contado con hasta 2 decimales.');
      return;
    }
    this.busy.set(true);
    try {
      this.report.set(await this.api.closeShift(this.id, amount, report.shift.totals.saleCount));
    } catch (error) {
      this.error.set(errorMessage(error));
      if (error instanceof HttpErrorResponse && error.status === 409) await this.load();
    } finally {
      this.busy.set(false);
    }
  }
}
