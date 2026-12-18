import { Injectable, inject } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { LocalNotifications } from '@capacitor/local-notifications';
import { UserService } from './user-service';

@Injectable({ providedIn: 'root' })
export class PushNotificationService {
  private userService = inject(UserService);

  async init() {
    if (!Capacitor.isNativePlatform()) return;

    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === 'prompt') {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== 'granted') return;

    try {
      await LocalNotifications.requestPermissions();
    } catch (e) {
      console.error('Permiso de notificaciones locales', e);
    }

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

    // App abierta: Android no la muestra solo, así que la publicamos en la barra de notificaciones
    await PushNotifications.addListener('pushNotificationReceived', async n => {
      try {
        await LocalNotifications.schedule({
          notifications: [
            {
              id: Date.now() % 2147483647,
              title: n.title ?? 'Notificación',
              body: n.body ?? '',
            },
          ],
        });
      } catch (e) {
        console.error('No se pudo mostrar la notificación', e);
      }
    });

    await PushNotifications.register();
  }
}
