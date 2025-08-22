// PATH: frontend/src/app/features/assets/pages/asset-form.page.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AssetsApiService, Asset, CreateAssetRequest, UpdateAssetRequest } from '../services/assets.api';

@Component({
 selector: 'app-asset-form',
 standalone: true,
 imports: [
   CommonModule,
   ReactiveFormsModule,
   MatCardModule,
   MatFormFieldModule,
   MatInputModule,
   MatSelectModule,
   MatButtonModule,
   MatIconModule,
   MatDatepickerModule,
   MatNativeDateModule,
   MatSnackBarModule,
   MatProgressSpinnerModule,
   MatToolbarModule
 ],
 template: `
   <div class="form-container">
     <mat-toolbar class="form-toolbar">
       <button mat-icon-button (click)="goBack()">
         <mat-icon>arrow_back</mat-icon>
       </button>
       <span>{{ isEditMode ? 'Editar Equipo' : 'Nuevo Equipo' }}</span>
       <span class="spacer"></span>
       <button mat-icon-button *ngIf="isEditMode && currentAsset" (click)="generateQR()">
         <mat-icon>qr_code</mat-icon>
       </button>
     </mat-toolbar>

     <mat-card class="form-card">
       <mat-card-content>
         <form [formGroup]="assetForm" (ngSubmit)="onSubmit()">

           <!-- Información básica -->
           <div class="form-section">
             <h3>Información Básica</h3>

             <div class="form-row">
               <mat-form-field appearance="outline" class="full-width">
                 <mat-label>Nombre del equipo *</mat-label>
                 <input matInput formControlName="name" placeholder="Ej: Laptop Dell XPS">
                 <mat-error *ngIf="assetForm.get('name')?.hasError('required')">
                   El nombre es requerido
                 </mat-error>
               </mat-form-field>
             </div>

             <div class="form-row">
               <mat-form-field appearance="outline" class="half-width">
                 <mat-label>Tipo *</mat-label>
                 <mat-select formControlName="type">
                   <mat-option value="laptop">Laptop</mat-option>
                   <mat-option value="desktop">Desktop</mat-option>
                   <mat-option value="tablet">Tablet</mat-option>
                   <mat-option value="projector">Proyector</mat-option>
                   <mat-option value="camera">Cámara</mat-option>
                   <mat-option value="printer">Impresora</mat-option>
                   <mat-option value="monitor">Monitor</mat-option>
                   <mat-option value="other">Otro</mat-option>
                 </mat-select>
                 <mat-error *ngIf="assetForm.get('type')?.hasError('required')">
                   El tipo es requerido
                 </mat-error>
               </mat-form-field>

               <mat-form-field appearance="outline" class="half-width">
                 <mat-label>Número de serie *</mat-label>
                 <input matInput formControlName="serialNumber" placeholder="Ej: ABC123456">
                 <mat-error *ngIf="assetForm.get('serialNumber')?.hasError('required')">
                   El número de serie es requerido
                 </mat-error>
               </mat-form-field>
             </div>

             <div class="form-row">
               <mat-form-field appearance="outline" class="half-width">
                 <mat-label>Marca *</mat-label>
                 <input matInput formControlName="brand" placeholder="Ej: Dell">
                 <mat-error *ngIf="assetForm.get('brand')?.hasError('required')">
                   La marca es requerida
                 </mat-error>
               </mat-form-field>

               <mat-form-field appearance="outline" class="half-width">
                 <mat-label>Modelo *</mat-label>
                 <input matInput formControlName="model" placeholder="Ej: XPS 13">
                 <mat-error *ngIf="assetForm.get('model')?.hasError('required')">
                   El modelo es requerido
                 </mat-error>
               </mat-form-field>
             </div>
           </div>

           <!-- Estado y ubicación -->
           <div class="form-section">
             <h3>Estado y Ubicación</h3>

             <div class="form-row">
               <mat-form-field appearance="outline" class="half-width">
                 <mat-label>Estado</mat-label>
                 <mat-select formControlName="status">
                   <mat-option value="available">Disponible</mat-option>
                   <mat-option value="loaned">Prestado</mat-option>
                   <mat-option value="maintenance">En Mantenimiento</mat-option>
                   <mat-option value="retired">Retirado</mat-option>
                 </mat-select>
               </mat-form-field>

               <mat-form-field appearance="outline" class="half-width">
                 <mat-label>Condición *</mat-label>
                 <mat-select formControlName="condition">
                   <mat-option value="excellent">Excelente</mat-option>
                   <mat-option value="good">Bueno</mat-option>
                   <mat-option value="fair">Regular</mat-option>
                   <mat-option value="poor">Malo</mat-option>
                 </mat-select>
                 <mat-error *ngIf="assetForm.get('condition')?.hasError('required')">
                   La condición es requerida
                 </mat-error>
               </mat-form-field>
             </div>

             <div class="form-row">
               <mat-form-field appearance="outline" class="full-width">
                 <mat-label>Ubicación *</mat-label>
                 <input matInput formControlName="location" placeholder="Ej: Oficina Principal, Aula 1">
                 <mat-error *ngIf="assetForm.get('location')?.hasError('required')">
                   La ubicación es requerida
                 </mat-error>
               </mat-form-field>
             </div>
           </div>

           <!-- Fechas importantes -->
           <div class="form-section">
             <h3>Fechas Importantes</h3>

             <div class="form-row">
               <mat-form-field appearance="outline" class="half-width">
                 <mat-label>Fecha de compra *</mat-label>
                 <input matInput [matDatepicker]="purchasePicker" formControlName="purchaseDate">
                 <mat-datepicker-toggle matIconSuffix [for]="purchasePicker"></mat-datepicker-toggle>
                 <mat-datepicker #purchasePicker></mat-datepicker>
                 <mat-error *ngIf="assetForm.get('purchaseDate')?.hasError('required')">
                   La fecha de compra es requerida
                 </mat-error>
               </mat-form-field>

               <mat-form-field appearance="outline" class="half-width">
                 <mat-label>Vencimiento de garantía</mat-label>
                 <input matInput [matDatepicker]="warrantyPicker" formControlName="warrantyExpiry">
                 <mat-datepicker-toggle matIconSuffix [for]="warrantyPicker"></mat-datepicker-toggle>
                 <mat-datepicker #warrantyPicker></mat-datepicker>
               </mat-form-field>
             </div>
           </div>

           <!-- Notas adicionales -->
           <div class="form-section">
             <h3>Información Adicional</h3>

             <div class="form-row">
               <mat-form-field appearance="outline" class="full-width">
                 <mat-label>Notas</mat-label>
                 <textarea matInput formControlName="notes" rows="4"
                   placeholder="Información adicional sobre el equipo..."></textarea>
               </mat-form-field>
             </div>
           </div>

           <!-- Botones de acción -->
           <div class="form-actions">
             <button type="button" mat-button (click)="goBack()">
               Cancelar
             </button>
             <button type="submit" mat-raised-button color="primary"
               [disabled]="assetForm.invalid || isLoading">
               <mat-spinner diameter="20" *ngIf="isLoading"></mat-spinner>
               {{ isLoading ? 'Guardando...' : (isEditMode ? 'Actualizar' : 'Crear') }}
             </button>
           </div>
         </form>
       </mat-card-content>
     </mat-card>
   </div>
 `,
 styles: [`
   .form-container {
     max-width: 800px;
     margin: 0 auto;
     padding: 20px;
   }

   .form-toolbar {
     margin-bottom: 20px;
     border-radius: 4px;
   }

   .spacer {
     flex: 1 1 auto;
   }

   .form-card {
     padding: 20px;
   }

   .form-section {
     margin-bottom: 32px;
   }

   .form-section h3 {
     margin: 0 0 16px 0;
     color: #1976d2;
     font-weight: 500;
   }

   .form-row {
     display: flex;
     gap: 16px;
     margin-bottom: 16px;
   }

   .full-width {
     width: 100%;
   }

   .half-width {
     flex: 1;
   }

   .form-actions {
     display: flex;
     justify-content: flex-end;
     gap: 16px;
     margin-top: 32px;
     padding-top: 16px;
     border-top: 1px solid #e0e0e0;
   }

   mat-spinner {
     margin-right: 8px;
   }

   @media (max-width: 768px) {
     .form-container {
       padding: 16px;
     }

     .form-row {
       flex-direction: column;
       gap: 8px;
     }

     .half-width {
       width: 100%;
     }

     .form-actions {
       flex-direction: column-reverse;
     }
   }
 `]
})
export class AssetFormPage implements OnInit {
 assetForm: FormGroup;
 isEditMode = false;
 isLoading = false;
 assetId: string | null = null;
 currentAsset: Asset | null = null;

 constructor(
   private fb: FormBuilder,
   private assetsApi: AssetsApiService,
   private router: Router,
   private route: ActivatedRoute,
   private snackBar: MatSnackBar
 ) {
   this.assetForm = this.createForm();
 }

 ngOnInit(): void {
   this.assetId = this.route.snapshot.paramMap.get('id');
   this.isEditMode = !!this.assetId;

   if (this.isEditMode && this.assetId) {
     this.loadAsset(this.assetId);
   }
 }

 private createForm(): FormGroup {
   return this.fb.group({
     name: ['', [Validators.required, Validators.minLength(2)]],
     type: ['', Validators.required],
     serialNumber: ['', Validators.required],
     brand: ['', Validators.required],
     model: ['', Validators.required],
     status: ['available'],
     condition: ['', Validators.required],
     location: ['', Validators.required],
     purchaseDate: ['', Validators.required],
     warrantyExpiry: [''],
     notes: ['']
   });
 }

 private loadAsset(id: string): void {
   this.isLoading = true;

   this.assetsApi.getAssetById(id).subscribe({
     next: (asset) => {
       this.currentAsset = asset;
       this.populateForm(asset);
       this.isLoading = false;
     },
     error: (error) => {
       console.error('Error loading asset:', error);
       this.snackBar.open('Error al cargar el equipo', 'Cerrar', { duration: 3000 });
       this.goBack();
     }
   });
 }

 private populateForm(asset: Asset): void {
   this.assetForm.patchValue({
     name: asset.name,
     type: asset.type,
     serialNumber: asset.serialNumber,
     brand: asset.brand,
     model: asset.model,
     status: asset.status,
     condition: asset.condition,
     location: asset.location,
     purchaseDate: new Date(asset.purchaseDate),
     warrantyExpiry: asset.warrantyExpiry ? new Date(asset.warrantyExpiry) : null,
     notes: asset.notes || ''
   });
 }

 onSubmit(): void {
   if (this.assetForm.valid && !this.isLoading) {
     this.isLoading = true;

     const formData = this.assetForm.value;

     // Formatear fechas
     const assetData = {
       ...formData,
       purchaseDate: formData.purchaseDate.toISOString().split('T')[0],
       warrantyExpiry: formData.warrantyExpiry ?
         formData.warrantyExpiry.toISOString().split('T')[0] : undefined
     };

     if (this.isEditMode && this.assetId) {
       this.updateAsset(this.assetId, assetData);
     } else {
       this.createAsset(assetData);
     }
   }
 }

 private createAsset(assetData: CreateAssetRequest): void {
   this.assetsApi.createAsset(assetData).subscribe({
     next: (asset) => {
       this.snackBar.open('Equipo creado exitosamente', 'Cerrar', { duration: 3000 });
       this.router.navigate(['/assets', asset.id]);
     },
     error: (error) => {
       console.error('Error creating asset:', error);
       this.snackBar.open('Error al crear el equipo', 'Cerrar', { duration: 3000 });
       this.isLoading = false;
     }
   });
 }

 private updateAsset(id: string, assetData: UpdateAssetRequest): void {
   this.assetsApi.updateAsset(id, assetData).subscribe({
     next: (asset) => {
       this.snackBar.open('Equipo actualizado exitosamente', 'Cerrar', { duration: 3000 });
       this.router.navigate(['/assets', asset.id]);
     },
     error: (error) => {
       console.error('Error updating asset:', error);
       this.snackBar.open('Error al actualizar el equipo', 'Cerrar', { duration: 3000 });
       this.isLoading = false;
     }
   });
 }

 generateQR(): void {
   if (this.assetId) {
     this.assetsApi.generateQR(this.assetId).subscribe({
       next: (response) => {
         this.snackBar.open('Código QR generado exitosamente', 'Cerrar', { duration: 3000 });
         // Aquí podrías abrir un modal para mostrar el QR o descargar
       },
       error: (error) => {
         this.snackBar.open('Error al generar código QR', 'Cerrar', { duration: 3000 });
       }
     });
   }
 }

 goBack(): void {
   this.router.navigate(['/assets']);
 }
}
