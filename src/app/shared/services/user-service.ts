import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { UpdateUserRequest, User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private url = 'https://ceutec-wallet-api.azurewebsites.net/api/users/me';

  getMe(): Observable<User> {
    return this.http.get<User>(this.url);
  }

  updateMe(data: UpdateUserRequest): Observable<unknown> {
    return this.http.put(this.url, data);
  }

  saveFcmToken(fcmToken: string): Observable<unknown> {
    return this.http.put(`${this.url}/fcm-token`, { fcmToken });
  }
}
