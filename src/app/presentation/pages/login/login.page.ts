import { HttpErrorResponse } from '@angular/common/http';
import { NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonLoading, ToastController } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { eyeOffOutline, eyeOutline } from 'ionicons/icons';
import { finalize } from 'rxjs';
import { AuthService } from '../../../application/services/auth.service';
import { ClientProfileService } from '../../../application/services/client-profile.service';

@Component({
  selector: 'app-login',
  standalone: true,
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [NgIf, ReactiveFormsModule, RouterLink, IonButton, IonContent, IonIcon, IonLoading],
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly clientProfile = inject(ClientProfileService);
  private readonly toastController = inject(ToastController);

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  showPassword = false;
  isLoading = false;

  constructor() {
    addIcons({ eyeOutline, eyeOffOutline });
  }

  get emailControl() { return this.loginForm.controls.email; }
  get passwordControl() { return this.loginForm.controls.password; }
  get isEmailInvalid(): boolean { return this.emailControl.invalid && this.emailControl.touched; }
  get isPasswordInvalid(): boolean { return this.passwordControl.invalid && this.passwordControl.touched; }

  get emailError(): string {
    return this.emailControl.hasError('required')
      ? 'El correo electrónico es obligatorio.'
      : 'Correo inválido.';
  }

  get passwordError(): string {
    return this.passwordControl.hasError('required')
      ? 'La contraseña es obligatoria.'
      : 'Mínimo 6 caracteres.';
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  notifyInvalid(): void {
    if (this.isLoading || this.loginForm.valid) return;
    this.loginForm.markAllAsTouched();
    void this.showToast('Por favor, corrige los campos marcados en rojo', 'danger');
  }

  submitLogin(): void {
    if (this.isLoading) return;
    if (this.loginForm.invalid) {
      this.notifyInvalid();
      return;
    }

    this.isLoading = true;
    const { email, password } = this.loginForm.getRawValue();

    this.authService
      .login({ email: email.trim(), password })
      .pipe(finalize(() => { this.isLoading = false; }))
      .subscribe({
        next: async (response) => {
          try {
            await this.authService.saveSession(response);
            this.clientProfile.startDemoSession(response.email);
            void this.showToast('¡Bienvenido! Sesión iniciada correctamente.', 'success');
            this.isLoading = false; await new Promise(resolve => setTimeout(resolve, 600)); await this.router.navigateByUrl('/tabs/home', { replaceUrl: true });
          } catch {
            void this.showToast('No se pudo guardar la sesión en el dispositivo.', 'danger');
          }
        },
        error: (error: HttpErrorResponse) => {
          void this.showToast(this.getErrorMessage(error), 'danger');
        },
      });
  }

  forgotPassword(): void {
    void this.showToast('Recuperación no disponible por ahora.', 'medium');
  }

  private getErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 0) return 'No se pudo conectar con el servidor. Revisa tu conexión.';
    const apiMessage = error.error?.title ?? error.error?.detail ?? error.error?.message;
    return typeof apiMessage === 'string' && apiMessage
      ? apiMessage
      : 'No se pudo iniciar sesión. Inténtalo de nuevo.';
  }

  private async showToast(message: string, color: 'success' | 'danger' | 'medium'): Promise<void> {
    const toast = await this.toastController.create({ message, duration: 3000, position: 'top', color });
    await toast.present();
  }
}
