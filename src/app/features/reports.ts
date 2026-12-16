import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, DailyReport, errorMessage } from '../core/api';
import { dateTime, money } from '../core/format';
import { SalesDetails } from '../shared/sales-details';

@Component({
  imports: [FormsModule, RouterLink, SalesDetails],
  template: `
    <header class="page-heading">
      <div><h1>Ventas del día</h1><p class="muted">Consultá las ventas y las cajas por fecha.</p></div>
      <form class="day-filter" (ngSubmit)="load(date())">
        <label>Fecha<input type="date" name="date" [ngModel]="date()" (ngModelChange)="date.set($event)" required /></label>
        <button class="button secondary" type="submit" [disabled]="loading() || !date()">Consultar</button>
        <button class="button ghost" type="button" [disabled]="loading()" (click)="load()">Hoy</button>
      </form>
    </header>
    @if (loading()) { <p class="notice" role="status">Consultando ventas…</p> }
    @if (error()) { <div class="notice error row"><span role="alert">{{ error() }}</span>
      <button type="button" class="button secondary" (click)="load(date())">Reintentar</button></div> }
    @if (report(); as data) {
      <div class="metrics">
        <div class="metric"><span>Ventas totales · {{ data.details.totals.saleCount }} operaciones</span><strong>{{ money(data.details.totals.total) }}</strong></div>
        <div class="metric"><span>Ventas en efectivo</span><strong>{{ money(data.details.totals.cash) }}</strong></div>
        <div class="metric"><span>Transferencias</span><strong>{{ money(data.details.totals.transfer) }}</strong></div>
      </div>
      <div class="report-layout">
        <div class="report-details"><app-sales-details [details]="data.details" /></div>
        <section class="panel checkout"><h2>Cajas del período</h2>
          @for (shift of data.shifts; track shift.id) {
            <a class="shift-link" [routerLink]="['/caja', shift.id]">
              <span><strong>Caja #{{ shift.id }}</strong><small>{{ dateTime(shift.openedAt) }} · {{ shift.closedAt ? 'Cerrada' : 'Abierta' }}</small></span>
              <span aria-hidden="true">›</span>
            </a>
            <dl class="summary-list compact-list">
              <div><dt>Efectivo inicial</dt><dd>{{ money(shift.openingCash) }}</dd></div>
              <div><dt>Efectivo esperado</dt><dd>{{ money(shift.expectedCash) }}</dd></div>
            </dl>
          } @empty { <p class="muted">No hay cajas para esta fecha.</p> }
        </section>
      </div>
    }
  `,
})
export class Reports {
  private readonly api = inject(Api);
  protected readonly report = signal<DailyReport | null>(null);
  protected readonly date = signal('');
  protected readonly error = signal('');
  protected readonly loading = signal(true);
  protected readonly money = money;
  protected readonly dateTime = dateTime;

  constructor() { void this.load(); }

  protected async load(date?: string) {
    this.loading.set(true);
    this.error.set('');
    this.report.set(null);
    try {
      const report = await this.api.daily(date || undefined);
      this.report.set(report);
      this.date.set(report.date);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
