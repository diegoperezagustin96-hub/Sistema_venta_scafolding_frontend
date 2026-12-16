import { Component, input } from '@angular/core';
import { Breakdown } from '../core/api';
import { dateTime, money, paymentLabels, quantity, rate, unitShort } from '../core/format';

@Component({
  selector: 'app-sales-details',
  template: `
    <section class="panel">
      <h2>Resumen por producto</h2>
      @if (details().products.length) {
        <div class="table-wrap"><table>
          <thead><tr><th>Producto</th><th>Cantidad</th><th>Subtotal</th></tr></thead>
          <tbody>@for (item of details().products; track item.productId + ':' + item.unit) {
            <tr><td><strong>{{ item.productName }}</strong></td><td>{{ quantity(item.quantity) }} {{ unitShort[item.unit] }}</td><td>{{ money(item.total) }}</td></tr>
          }</tbody>
        </table></div>
      } @else {
        <p class="empty compact">Todavía no hay productos vendidos.</p>
      }
    </section>
    <section class="panel">
      <h2>Detalle de ventas</h2>
      @for (sale of details().sales; track sale.id) {
        <details class="sale-detail">
          <summary><span><strong>Venta #{{ sale.id }}</strong><small>{{ dateTime(sale.soldAt) }} · {{ paymentLabels[sale.paymentMethod] }}</small></span><strong>{{ money(sale.total) }}</strong></summary>
          <p class="muted small">Caja #{{ sale.shiftId }} · {{ sale.soldBy }}</p>
          <div class="table-wrap"><table>
            <thead><tr><th>Producto</th><th>Cantidad</th><th>Precio</th><th>Subtotal</th></tr></thead>
            <tbody>@for (line of sale.lines; track $index) {
              <tr><td>{{ line.productName }}</td><td>{{ quantity(line.quantity) }} {{ unitShort[line.unit] }}</td>
                <td>{{ rate(line.price) }}</td><td>{{ money(line.subtotal) }}</td></tr>
            }</tbody>
          </table></div>
        </details>
      } @empty {
        <p class="empty compact">No hay ventas para este período.</p>
      }
    </section>
  `,
})
export class SalesDetails {
  readonly details = input.required<Breakdown>();
  protected readonly money = money;
  protected readonly rate = rate;
  protected readonly quantity = quantity;
  protected readonly dateTime = dateTime;
  protected readonly unitShort = unitShort;
  protected readonly paymentLabels = paymentLabels;
}
