import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth } from '../core/auth';
import { errorMessage } from '../core/api';

@Component({
  imports: [ReactiveFormsModule],
  template: `
    <header class="page-heading"><div><h1>Mi cuenta</h1><p class="muted">{{ auth.user()?.userName }}</p></div></header>
    <section class="panel narrow">
      <h2>Cambiar contraseña</h2>
      <form class="stack" [formGroup]="form" (ngSubmit)="save()">
        <label>Contraseña actual<input type="password" formControlName="current" autocomplete="current-password" maxlength="256" required /></label>
        <label>Nueva contraseña<input type="password" formControlName="password" autocomplete="new-password" minlength="12" maxlength="256" required /></label>
        <p class="muted small">Usá al menos 12 caracteres.</p>
        <label>Repetí la nueva contraseña<input type="password" formControlName="repeat" autocomplete="new-password" maxlength="256" required /></label>
        @if (error()) { <p class="notice error" role="alert">{{ error() }}</p> }
        @if (saved()) { <p class="notice success" role="status">Contraseña actualizada.</p> }
        <button class="button primary" [disabled]="busy() || form.invalid" type="submit">{{ busy() ? 'Guardando…' : 'Guardar contraseña' }}</button>
      </form>
    </section>
  `,
})
export class Account {
  protected readonly auth = inject(Auth);
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');
  protected readonly form = new FormGroup({
    current: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(12)] }),
    repeat: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected async save() {
    if (this.form.invalid || this.busy()) return;
    this.saved.set(false);
    this.error.set('');
    const { current, password, repeat } = this.form.getRawValue();
    if (password !== repeat) {
      this.error.set('Las contraseñas nuevas no coinciden.');
      return;
    }
    this.busy.set(true);
    try {
      await this.auth.changePassword(current, password);
      this.form.reset();
      this.saved.set(true);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
