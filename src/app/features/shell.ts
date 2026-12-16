import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from '../core/auth';
import { errorMessage } from '../core/api';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="app-shell">
      <aside class="sidebar">
        <a routerLink="/" class="brand" aria-label="La Papa Hermanos, inicio">
          <span class="brand-mark" aria-hidden="true">LP</span><span>La Papa<span class="brand-sub">Hermanos</span></span>
        </a>
        <nav class="navigation" aria-label="Navegación principal">
          <a routerLink="/" routerLinkActive="selected" [routerLinkActiveOptions]="{exact: true}" ariaCurrentWhenActive="page"><span aria-hidden="true">⌂</span> Inicio</a>
          <a routerLink="/ventas" routerLinkActive="selected" ariaCurrentWhenActive="page"><span aria-hidden="true">≡</span> Ventas del día</a>
          @if (auth.user()?.isAdmin) {
            <a routerLink="/productos" routerLinkActive="selected" ariaCurrentWhenActive="page"><span aria-hidden="true">▤</span> Productos</a>
          }
          <a routerLink="/cuenta" routerLinkActive="selected" ariaCurrentWhenActive="page"><span aria-hidden="true">◉</span> Mi cuenta</a>
        </nav>
        <button type="button" class="sign-out" [disabled]="busy()" (click)="logout()">Cerrar sesión</button>
      </aside>
      <div class="work-area">
        <header class="topbar"><span>Ventas y caja</span><span class="account-name" [title]="auth.user()?.userName ?? ''">{{ auth.user()?.userName }}</span></header>
        <main id="main-content" class="page">
          @if (error()) { <p role="alert" class="notice error">{{ error() }}</p> }
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class Shell {
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  protected async logout() {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.auth.logout();
      await this.router.navigateByUrl('/ingresar');
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
