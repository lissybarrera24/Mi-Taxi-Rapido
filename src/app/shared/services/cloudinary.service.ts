import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

const CLOUD_NAME = 'tv1uz8fq';
const UPLOAD_PRESET = 'perfil_walletapp';

@Injectable({ providedIn: 'root' })
export class CloudinaryService {
  private http = inject(HttpClient);

  /** Sube una imagen a Cloudinary y devuelve la URL publica (secure_url). */
  uploadImage(file: Blob): Observable<string> {
    const form = new FormData();
    form.append('file', file);
    form.append('upload_preset', UPLOAD_PRESET);
    return this.http
      .post<{ secure_url: string }>(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, form)
      .pipe(map(res => res.secure_url));
  }
}
