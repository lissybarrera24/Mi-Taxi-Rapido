import { Injectable } from '@angular/core';
import type { Transaction } from '../domain/models/transaction.model';

/** Datos de ejemplo de la pantalla Home (saldo y últimas transacciones). */
@Injectable({ providedIn: 'root' })
export class HomeService {
  readonly userName = 'Christian';
  readonly balance = 14235.34;
  readonly transactions: Transaction[] = [
    { id: 1, title: 'Walmart', date: 'Hoy 12:32', amount: -35.23, icon: 'walmart' },
    { id: 2, title: 'Depósito', date: 'Ayer 02:12', amount: 430, icon: 'deposit' },
    { id: 3, title: 'Netflix', date: 'Ago 24 13:53', amount: -13, icon: 'netflix' },
  ];
}