import type { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

/** Rutas del Tabs: tabs/home, tabs/branches y tabs/profile. */
export const routes: Routes = [
  {
    path: '',
    component: TabsPage,
    children: [
      {
        path: 'home',
        loadComponent: () => import('../home/pages/home-page/home-page.page').then(p => p.HomePage),
      },
      {
        path: 'branches',
        loadComponent: () => import('../branches/pages/branches-page/branches-page.page').then(p => p.BranchesPage),
      },
      {
        path: 'profile',
        loadComponent: () => import('../profile/pages/profile-page/profile-page.page').then(p => p.ProfilePage),
      },
      { path: '', redirectTo: 'home', pathMatch: 'full' },
    ],
  },
];