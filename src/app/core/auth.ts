import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, firstValueFrom, throwError } from 'rxjs';

interface Session { userName: string; isAdmin: boolean; }

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  readonly user = signal<Session | null>(null);

  async restore() {
    if (this.user()) return this.user();
    const user = await firstValueFrom(this.http.get<Session>('/api/auth/session'));
    await this.csrf();
    this.user.set(user);
    return user;
  }

  async login(userName: string, password: string) {
    await this.csrf();
    const user = await firstValueFrom(this.http.post<Session>('/api/auth/login', { userName, password }));
    await this.csrf();
    this.user.set(user);
  }

  async logout() {
    await firstValueFrom(this.http.post<void>('/api/auth/logout', {}));
    this.user.set(null);
  }

  changePassword(currentPassword: string, newPassword: string) {
    return firstValueFrom(this.http.post<void>('/api/auth/password', { currentPassword, newPassword }));
  }

  private csrf() { return firstValueFrom(this.http.get<void>('/api/auth/csrf')); }
}

export const sessionGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);
  try {
    return await auth.restore() ? true : router.createUrlTree(['/ingresar']);
  } catch {
    return router.createUrlTree(['/ingresar'], { queryParams: { volver: state.url } });
  }
};

export const adminGuard: CanActivateFn = () =>
  inject(Auth).user()?.isAdmin ? true : inject(Router).createUrlTree(['/']);

export const sessionInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  return next(request).pipe(catchError((error: unknown) => {
    if (error instanceof HttpErrorResponse && error.status === 401 &&
        !request.url.startsWith('/api/auth/login') && auth.user()) {
      auth.user.set(null);
      void router.navigate(['/ingresar'], { queryParams: { volver: router.url } });
    }
    return throwError(() => error);
  }));
};
