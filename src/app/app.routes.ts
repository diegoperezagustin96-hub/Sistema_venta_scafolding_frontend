import { Routes } from '@angular/router';
import { adminGuard, sessionGuard } from './core/auth';

export const routes: Routes = [
  { path: 'ingresar', title: 'Ingresar | La Papa Hermanos', loadComponent: () => import('./features/login').then(m => m.Login) },
  {
    path: '', canActivate: [sessionGuard], loadComponent: () => import('./features/shell').then(m => m.Shell),
    children: [
      { path: '', title: 'Punto de venta | La Papa Hermanos', loadComponent: () => import('./features/pos').then(m => m.Pos) },
      { path: 'caja/abrir', title: 'Abrir caja | La Papa Hermanos', loadComponent: () => import('./features/register').then(m => m.OpenRegister) },
      { path: 'caja/:id', title: 'Caja | La Papa Hermanos', loadComponent: () => import('./features/register').then(m => m.Register) },
      { path: 'ventas', title: 'Ventas del día | La Papa Hermanos', loadComponent: () => import('./features/reports').then(m => m.Reports) },
      { path: 'productos', canActivate: [adminGuard], title: 'Productos | La Papa Hermanos', loadComponent: () => import('./features/products').then(m => m.Products) },
      { path: 'cuenta', title: 'Mi cuenta | La Papa Hermanos', loadComponent: () => import('./features/account').then(m => m.Account) },
    ],
  },
  { path: '**', redirectTo: '' },
];
