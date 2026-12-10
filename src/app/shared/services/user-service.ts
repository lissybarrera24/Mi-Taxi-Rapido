import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private url = 'https://ceutec-wallet-api.azurewebsites.net/api/users/me';

  getMe(): Observable<User> {
    return this.http.get<User>(this.url);
  }

  saveFcmToken(fcmToken: string): Observable<unknown> {
    return this.http.put(`${this.url}/fcm-token`, { fcmToken });
  }
}
