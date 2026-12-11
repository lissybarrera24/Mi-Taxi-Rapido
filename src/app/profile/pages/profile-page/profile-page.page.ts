import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { IonButton, IonContent, IonIcon, IonToast, LoadingController } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import { addIcons } from 'ionicons';
import {
  callOutline,
  cameraOutline,
  cardOutline,
  logOutOutline,
  mailOutline,
  personOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';
import { AuthService } from '../../../application/services/auth.service';
import { ClientProfileService } from '../../../application/services/client-profile.service';
import { UserService } from '../../../shared/services/user-service';
import { CloudinaryService } from '../../../shared/services/cloudinary.service';

type LoadingRef = Awaited<ReturnType<LoadingController['create']>>;

@Component({
  selector: 'app-profile',
  standalone: true,
  templateUrl: './profile-page.page.html',
  styleUrls: ['./profile-page.page.scss'],
  imports: [ReactiveFormsModule, IonButton, IonContent, IonIcon, IonToast],
})
export class ProfilePage {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly profileService = inject(ClientProfileService);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly cloudinary = inject(CloudinaryService);
  private readonly loadingCtrl = inject(LoadingController);

  readonly imageProfile = signal('');
  readonly displayName = signal('');
  readonly busy = signal(false);
  readonly toastOpen = signal(false);
  readonly toastMessage = signal('');
  readonly toastColor = signal<'success' | 'danger'>('danger');

  readonly profileForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(3), Validators.pattern(/.*\S.*/)]],
    identity: ['', [Validators.required, Validators.pattern(/^\d{13}$/)]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?\d{8,15}$/)]],
    email: [{ value: '', disabled: true }],
  });

  constructor() {
    addIcons({ personOutline, cardOutline, callOutline, mailOutline, logOutOutline, shieldCheckmarkOutline, cameraOutline });
  }

  ionViewWillEnter(): void {
    this.userService.getMe().subscribe({
      next: user => {
        this.profileForm.patchValue({
          fullName: user.name ?? '',
          identity: user.dni ?? '',
          phone: user.phoneNumber ?? '',
          email: user.email ?? '',
        });
        this.imageProfile.set(user.imageProfile ?? '');
        this.displayName.set(user.name ?? '');
      },
      error: () => this.showToast('No se pudo cargar el perfil', 'danger'),
    });
  }

  get nameControl() { return this.profileForm.controls.fullName; }
  get identityControl() { return this.profileForm.controls.identity; }
  get phoneControl() { return this.profileForm.controls.phone; }
  get nameInvalid(): boolean { return this.nameControl.invalid && this.nameControl.touched; }
  get identityInvalid(): boolean { return this.identityControl.invalid && this.identityControl.touched; }
  get phoneInvalid(): boolean { return this.phoneControl.invalid && this.phoneControl.touched; }

  get initials(): string {
    return this.displayName().trim().split(/\s+/).slice(0, 2)
      .map(word => word.charAt(0).toUpperCase()).join('');
  }

  get nameError(): string {
    return this.nameControl.hasError('required') || this.nameControl.hasError('pattern')
      ? 'Ingrese su nombre completo.' : 'Mínimo 3 caracteres.';
  }
  get identityError(): string { return 'La identidad debe tener 13 dígitos.'; }
  get phoneError(): string { return 'Ingrese un teléfono válido (8 dígitos).'; }

  notifyInvalid(): void {
    if (this.busy() || this.profileForm.valid) return;
    this.profileForm.markAllAsTouched();
    this.showToast('Por favor, corrige los campos marcados en rojo', 'danger');
  }

  async changePhoto(fileInput: HTMLInputElement): Promise<void> {
    if (this.busy()) return;

    // En el navegador (ionic serve) se usa el selector de archivos
    if (!Capacitor.isNativePlatform()) {
      fileInput.click();
      return;
    }

    const photo = await Camera.getPhoto({
      quality: 80,
      width: 800,
      resultType: CameraResultType.Uri,
      source: CameraSource.Prompt,
      promptLabelHeader: 'Foto de perfil',
      promptLabelPhoto: 'Elegir de la galería',
      promptLabelPicture: 'Tomar foto',
      promptLabelCancel: 'Cancelar',
    }).catch(() => null);

    if (!photo?.webPath) return;
    const blob = await (await fetch(photo.webPath)).blob();
    await this.uploadPhoto(blob);
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) await this.uploadPhoto(file);
  }

  private async uploadPhoto(blob: Blob): Promise<void> {
    const loading = await this.showLoading('Subiendo foto...');
    try {
      const url = await firstValueFrom(this.cloudinary.uploadImage(blob));
      this.imageProfile.set(url);
      this.showToast('Foto subida. Pulsa Guardar para aplicar los cambios.', 'success');
    } catch {
      this.showToast('No se pudo subir la foto', 'danger');
    } finally {
      await this.hideLoading(loading);
    }
  }

  async saveProfile(): Promise<void> {
    if (this.busy()) return;
    if (this.profileForm.invalid) {
      this.notifyInvalid();
      return;
    }
    const value = this.profileForm.getRawValue();
    const loading = await this.showLoading('Actualizando sus datos personales...');
    try {
      await firstValueFrom(
        this.userService.updateMe({
          name: value.fullName.trim(),
          phoneNumber: value.phone.trim(),
          dni: value.identity.trim(),
          imageProfile: this.imageProfile(),
        })
      );
      this.displayName.set(value.fullName.trim());
      this.showToast('Perfil Guardado', 'success');
    } catch (error) {
      this.showToast(this.errorMessage(error), 'danger');
    } finally {
      await this.hideLoading(loading);
    }
  }

  async logout(): Promise<void> {
    if (this.busy()) return;
    const loading = await this.showLoading('Cerrando sesión...');
    try {
      this.profileService.closeSession();
      await this.authService.logout();
    } finally {
      await this.hideLoading(loading);
    }
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  onToastDismissed(): void {
    this.toastOpen.set(false);
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) return 'No se pudo conectar con el servidor. Revisa tu conexión.';
      const api = error.error?.title ?? error.error?.detail ?? error.error?.message;
      if (typeof api === 'string' && api) return api;
    }
    return 'No se pudo guardar el perfil. Inténtalo de nuevo.';
  }

  private async showLoading(message: string): Promise<LoadingRef> {
    this.busy.set(true);
    const loading = await this.loadingCtrl.create({ message, backdropDismiss: false });
    await loading.present();
    return loading;
  }

  private async hideLoading(loading: LoadingRef): Promise<void> {
    await loading.dismiss();
    this.busy.set(false);
  }

  private showToast(message: string, color: 'success' | 'danger'): void {
    this.toastMessage.set(message);
    this.toastColor.set(color);
    this.toastOpen.set(true);
  }
}
