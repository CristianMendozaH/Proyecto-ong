// PATH: frontend/src/app/features/auth/login/login.page.ts

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../../core/services/api.service';

interface LoginResponse {
 token: string;
 user: {
   id: string;
   email: string;
   name: string;
   role: string;
 };
}

@Component({
 selector: 'app-login',
 standalone: true,
 imports: [
   CommonModule,
   ReactiveFormsModule,
   MatCardModule,
   MatFormFieldModule,
   MatInputModule,
   MatButtonModule,
   MatProgressSpinnerModule,
   MatSnackBarModule
 ],
 template: `
   <div class="login-container">
     <mat-card class="login-card">
       <mat-card-header>
         <mat-card-title>Iniciar Sesión</mat-card-title>
         <mat-card-subtitle>Sistema de Gestión de Equipos</mat-card-subtitle>
       </mat-card-header>

       <mat-card-content>
         <form [formGroup]="loginForm" (ngSubmit)="onLogin()">
           <mat-form-field appearance="outline" class="full-width">
             <mat-label>Correo electrónico</mat-label>
             <input matInput type="email" formControlName="email" required>
             <mat-error *ngIf="loginForm.get('email')?.hasError('required')">
               El correo es requerido
             </mat-error>
             <mat-error *ngIf="loginForm.get('email')?.hasError('email')">
               Ingrese un correo válido
             </mat-error>
           </mat-form-field>

           <mat-form-field appearance="outline" class="full-width">
             <mat-label>Contraseña</mat-label>
             <input matInput type="password" formControlName="password" required>
             <mat-error *ngIf="loginForm.get('password')?.hasError('required')">
               La contraseña es requerida
             </mat-error>
           </mat-form-field>

           <button
             mat-raised-button
             color="primary"
             type="submit"
             class="full-width login-button"
             [disabled]="loginForm.invalid || isLoading">
             <mat-spinner diameter="20" *ngIf="isLoading"></mat-spinner>
             {{ isLoading ? 'Iniciando sesión...' : 'Iniciar Sesión' }}
           </button>
         </form>
       </mat-card-content>
     </mat-card>
   </div>
 `,
 styles: [`
   .login-container {
     display: flex;
     justify-content: center;
     align-items: center;
     min-height: 100vh;
     background-color: #f5f5f5;
     padding: 20px;
   }

   .login-card {
     width: 100%;
     max-width: 400px;
     padding: 20px;
   }

   .full-width {
     width: 100%;
     margin-bottom: 16px;
   }

   .login-button {
     height: 48px;
     margin-top: 16px;
   }

   mat-card-header {
     text-align: center;
     margin-bottom: 20px;
   }

   mat-spinner {
     margin-right: 8px;
   }
 `]
})
export class LoginPage {
 loginForm: FormGroup;
 isLoading = false;

 constructor(
   private fb: FormBuilder,
   private apiService: ApiService,
   private router: Router,
   private snackBar: MatSnackBar
 ) {
   this.loginForm = this.fb.group({
     email: ['', [Validators.required, Validators.email]],
     password: ['', Validators.required]
   });
 }

 onLogin(): void {
   if (this.loginForm.valid && !this.isLoading) {
     this.isLoading = true;

     const loginData = this.loginForm.value;

     this.apiService.post<LoginResponse>('/auth/login', loginData).subscribe({
       next: (response) => {
         // Guardar token y datos del usuario en localStorage
         localStorage.setItem('authToken', response.token);
         localStorage.setItem('currentUser', JSON.stringify(response.user));

         // Mostrar mensaje de éxito
         this.snackBar.open('Inicio de sesión exitoso', 'Cerrar', {
           duration: 3000,
           panelClass: ['success-snackbar']
         });

         // Navegar al dashboard
         this.router.navigate(['/dashboard']);
       },
       error: (error) => {
         this.isLoading = false;

         // Mostrar mensaje de error
         const errorMessage = error.message || 'Error al iniciar sesión';
         this.snackBar.open(errorMessage, 'Cerrar', {
           duration: 5000,
           panelClass: ['error-snackbar']
         });
       }
     });
   }
 }
}
