import { Component, inject } from '@angular/core';
import { IonContent, IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { arrowDownOutline, arrowUpOutline, chevronForwardOutline, person, swapHorizontalOutline } from 'ionicons/icons';
import { HomeService } from '../../application/home.service';

@Component({
  selector: 'app-home-page',
  standalone: true,
  templateUrl: './home-page.page.html',
  styleUrls: ['./home-page.page.scss'],
  imports: [IonContent, IonIcon],
})
export class HomePage {
  private readonly home = inject(HomeService);
  private readonly money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  readonly userName = this.home.userName;
  readonly transactions = this.home.transactions;

  constructor() {
    addIcons({ arrowDownOutline, arrowUpOutline, chevronForwardOutline, person, swapHorizontalOutline });
  }

  get balanceInteger(): string {
    return this.money.format(this.home.balance).split('.')[0];
  }

  get balanceDecimals(): string {
    return '.' + this.money.format(this.home.balance).split('.')[1];
  }

  formatAmount(amount: number): string {
    return `${amount < 0 ? '-' : '+'}L ${this.money.format(Math.abs(amount))}`;
  }
}