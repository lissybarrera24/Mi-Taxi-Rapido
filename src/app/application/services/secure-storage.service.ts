import { Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import * as CryptoJS from 'crypto-js';

const SECRET_KEY = 'tapnpay-wallet-2026-clave-secreta';

/** Guarda valores en las preferencias del dispositivo, cifrados con AES. */
@Injectable({ providedIn: 'root' })
export class SecureStorageService {
  async set(key: string, value: string): Promise<void> {
    const encrypted = CryptoJS.AES.encrypt(value, SECRET_KEY).toString();
    await Preferences.set({ key, value: encrypted });
  }

  async get(key: string): Promise<string | null> {
    const { value } = await Preferences.get({ key });
    if (!value) return null;
    try {
      const decrypted = CryptoJS.AES.decrypt(value, SECRET_KEY).toString(CryptoJS.enc.Utf8);
      return decrypted || null;
    } catch {
      return null;
    }
  }

  async remove(key: string): Promise<void> {
    await Preferences.remove({ key });
  }
}