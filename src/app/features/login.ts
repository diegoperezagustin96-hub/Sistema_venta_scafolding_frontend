import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Auth } from '../core/auth';
import { errorMessage } from '../core/api';

@Component({
  imports: [ReactiveFormsModule],
  template: `
    <main class="login-page">
      <section class="login-card" aria-labelledby="login-title">
        <div class="brand login-brand"><span class="brand-mark" aria-hidden="true">LP</span><span>La Papa<span class="brand-sub">Hermanos</span></span></div>
        <h1 id="login-title">Iniciar sesión</h1>
        <p class="muted">Ingresá al sistema de ventas y caja.</p>
        <form class="stack" [formGroup]="form" (ngSubmit)="login()">
          <label>Usuario<input formControlName="userName" autocomplete="username" maxlength="256" required /></label>
          <label>Contraseña<input formControlName="password" type="password" autocomplete="current-password" maxlength="256" required /></label>
          @if (error()) { <p role="alert" class="notice error">{{ error() }}</p> }
          <button class="button primary" [disabled]="busy() || form.invalid" type="submit">{{ busy() ? 'Ingresando…' : 'Ingresar' }}</button>
        </form>
      </section>
    </main>
  `,
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = new FormGroup({
    userName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected async login() {
    if (this.busy() || this.form.invalid) return;
    this.busy.set(true);
    this.error.set('');
    const { userName, password } = this.form.getRawValue();
    try {
      await this.auth.login(userName, password);
      const next = this.route.snapshot.queryParamMap.get('volver');
      await this.router.navigateByUrl(next?.startsWith('/') && !next.startsWith('//') && !next.startsWith('/ingresar') ? next : '/');
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
      this.form.controls.password.reset();
    }
  }
}
