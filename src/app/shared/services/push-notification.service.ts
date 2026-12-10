import { Injectable, inject } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { ToastController } from '@ionic/angular';
import { UserService } from './user-service';

@Injectable({ providedIn: 'root' })
export class PushNotificationService {
  private userService = inject(UserService);
  private toastCtrl = inject(ToastController);

  async init() {
    if (!Capacitor.isNativePlatform()) return;

    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === 'prompt') {
      perm = await PushNotifications.requestPermissions();
   perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== 'granted') return;

    await PushNotifications.removeAllListeners();

    await PushNotifications.addListener('registration', token => {
      console.log('FCM token:', token.value);
      this.userService.saveFcmToken(token.value).subscribe({
        next: () => console.log('Token guardado en el API'),
        error: e => console.error('Error guardando token', e),
      });
    });

    await PushNotifications.addListener('registrationError', err =>
      console.error('Error de registro push', err)
    );

    await PushNotifications.addListener('pushNotificationReceived', async n => {
      const toast = await this.toastCtrl.create({
        message: `${n.title ?? ''} ${n.body ?? ''}`,
        duration: 3000,
        position: 'top',
      });
      await toast.present();
    });

    await PushNotifications.register();
  }
}
