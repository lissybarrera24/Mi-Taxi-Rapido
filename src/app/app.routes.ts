import type { Routes } from '@angular/router';
import { authGuard } from './shared/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'tabs/home', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./presentation/pages/login/login.page').then(p => p.LoginPage),
  },
  {
    path: 'register',
    loadComponent: () => import('./presentation/pages/register/register.page').then(p => p.RegisterPage),
  },
  {
    path: 'verify-email',
    loadComponent: () => import('./presentation/pages/verify-email/verify-email.page').then(p => p.VerifyEmailPage),
  },
  {
    path: 'tabs',
    canActivate: [authGuard],
    loadChildren: () => import('./tabs/tabs.routes').then(m => m.routes),
  },
  {
    path: 'transactions',
    canActivate: [authGuard],
    loadComponent: () => import('./transactions/pages/transactions/transactions.page').then(p => p.TransactionsPage),
  },
  { path: '**', redirectTo: 'tabs/home' },
];
