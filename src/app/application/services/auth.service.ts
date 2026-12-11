import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { SecureStorageService } from './secure-storage.service';

const API_URL = 'https://ceutec-wallet-api.azurewebsites.net/api/auth';
const TOKEN_KEY = 'auth_token';
const UID_KEY = 'auth_uid';

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  phoneNumber: string;
}

export interface VerifyEmailRequest {
  email: string;
  code: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  uid: string;
  email: string;
  displayName: string;
  idToken: string;
  refreshToken: string;
  expiresAtUtc: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private storage = inject(SecureStorageService);

  register(data: RegisterRequest): Observable<unknown> {
    return this.http.post(`${API_URL}/register`, data);
  }

  verifyEmail(data: VerifyEmailRequest): Observable<unknown> {
    return this.http.post(`${API_URL}/verify-email`, data);
  }

  resendVerificationCode(email: string): Observable<unknown> {
    return this.http.post(`${API_URL}/resend-verification-code`, { email });
  }

  login(data: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_URL}/login`, data);
  }

  async saveSession(response: LoginResponse): Promise<void> {
    await this.storage.set(TOKEN_KEY, response.idToken);
    await this.storage.set(UID_KEY, response.uid);
  }

  getToken(): Promise<string | null> {
    return this.storage.get(TOKEN_KEY);
  }

  async isLoggedIn(): Promise<boolean> {
    return !!(await this.getToken());
  }

  async logout(): Promise<void> {
    try { await firstValueFrom(this.http.post(`${API_URL}/logout`, null)); } catch { /* si falla, igual se cierra la sesion local */ }
    await this.storage.remove(TOKEN_KEY);
    await this.storage.remove(UID_KEY);
  }
}

export interface UpdateUserRequest {
  name: string;
  phoneNumber: string;
  dni: string;
  imageProfile: string;
}
