import { Component, computed, inject, signal } from '@angular/core';
import { IonContent, IonIcon, LoadingController, ToastController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { arrowDownOutline, arrowUpOutline, chevronForwardOutline, person, swapHorizontalOutline } from 'ionicons/icons';
import { UserService } from '../../../shared/services/user-service';
import { AccountService } from '../../../shared/services/account-service';
import { PushNotificationService } from '../../../shared/services/push-notification.service';
import { Movement } from '../../../shared/models/account.model';
import type { Transaction } from '../../domain/models/transaction.model';

@Component({
  selector: 'app-home-page',
  standalone: true,
  templateUrl: './home-page.page.html',
  styleUrls: ['./home-page.page.scss'],
  imports: [IonContent, IonIcon],
})
export class HomePage {
  private readonly userService = inject(UserService);
  private readonly accountService = inject(AccountService);
  private readonly pushService = inject(PushNotificationService);
  private readonly toastCtrl = inject(ToastController);
  private readonly loadingCtrl = inject(LoadingController);
  private readonly money = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  readonly userName = signal('');
  readonly currency = signal('HNL');
  readonly balance = signal(0);
  readonly transactions = signal<Transaction[]>([]);

  readonly balanceInteger = computed(() => this.money.format(this.balance()).split('.')[0]);
  readonly balanceDecimals = computed(() => '.' + this.money.format(this.balance()).split('.')[1]);

  constructor() {
    addIcons({ arrowDownOutline, arrowUpOutline, chevronForwardOutline, person, swapHorizontalOutline });
  }

  ionViewWillEnter() {
    // Cierra el aviso "Validando credenciales..." si quedó abierto después del login
    this.loadingCtrl.getTop().then(l => l?.dismiss()).catch(() => {});

    this.userService.getMe().subscribe({
      next: user => this.userName.set(user.name),
      error: () => this.showToast('No se pudo cargar el usuario'),
    });

    this.accountService.getAccount().subscribe({
      next: account => {
        this.currency.set(account.currency);
        this.balance.set(account.balance);
        this.transactions.set(account.movements.map(m => this.toTransaction(m)));
      },
      error: () => this.showToast('No se pudo cargar la cuenta'),
    });

    // Con la sesión iniciada, registra el token FCM y lo guarda en el API
    this.pushService.init();
  }

  formatAmount(amount: number): string {
    return `${amount < 0 ? '-' : '+'}L ${this.money.format(Math.abs(amount))}`;
  }

  private toTransaction(m: Movement): Transaction {
    const text = `${m.description} ${m.category}`.toLowerCase();
    const isOut = /debit|withdraw|retiro|expense|egreso|payment|pago|out/i.test(m.type);
 const amount = m.amount < 0 ? m.amount : isOut ? -m.amount : m.amount;
    const icon = text.includes('walmart') ? 'walmart' : text.includes('netflix') ? 'netflix' : 'deposit';
    const date = new Date(m.createdAtUtc).toLocaleString('es-HN', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    });
    return { id: m.id, title: m.description, date, amount, icon } as unknown as Transaction;
  }

  private async showToast(message: string) {
    const toast = await this.toastCtrl.create({ message, duration: 3000, position: 'top' });
    await toast.present();
  }
}
