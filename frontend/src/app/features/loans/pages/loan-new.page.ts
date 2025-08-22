// PATH: frontend/src/app/features/loans/pages/loan-new.page.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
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
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatStepperModule } from '@angular/material/stepper';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chip';
import { Observable, startWith, map } from 'rxjs';
import { LoansApiService, CreateLoanRequest } from '../services/loans.api';
import { AssetsApiService, Asset } from '../../assets/services/assets.api';

interface AssetOption {
 id: string;
 name: string;
 type: string;
 brand: string;
 model: string;
 serialNumber: string;
 location: string;
 status: string;
}

@Component({
 selector: 'app-loan-new',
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
   MatToolbarModule,
   MatAutocompleteModule,
   MatStepperModule,
   MatDividerModule,
   MatChipsModule
 ],
 template: `
   <div class="loan-form-container">
     <mat-toolbar class="form-toolbar">
       <button mat-icon-button (click)="goBack()">
         <mat-icon>arrow_back</mat-icon>
       </button>
       <span>Registrar Nuevo Préstamo</span>
       <span class="spacer"></span>
       <button mat-icon-button matTooltip="Escanear QR">
         <mat-icon>qr_code_scanner</mat-icon>
       </button>
     </mat-toolbar>

     <mat-horizontal-stepper #stepper>
       <!-- Paso 1: Seleccionar Equipo -->
       <mat-step [stepControl]="assetStepForm" label="Seleccionar Equipo">
         <mat-card class="step-card">
           <mat-card-header>
             <mat-card-title>
               <mat-icon>devices</mat-icon>
               Seleccionar Equipo
             </mat-card-title>
             <mat-card-subtitle>Elige el equipo que será prestado</mat-card-subtitle>
           </mat-card-header>

           <mat-card-content>
             <form [formGroup]="assetStepForm">
               <div class="form-row">
                 <mat-form-field appearance="outline" class="full-width">
                   <mat-label>Buscar equipo</mat-label>
                   <input matInput
                          formControlName="selectedAsset"
                          [matAutocomplete]="assetAutocomplete"
                          placeholder="Busca por nombre, marca, modelo o número de serie">
                   <mat-icon matSuffix>search</mat-icon>
                   <mat-autocomplete #assetAutocomplete="matAutocomplete"
                                    [displayWith]="displayAssetFn"
                                    (optionSelected)="onAssetSelected($event)">
                     <mat-option *ngFor="let asset of filteredAssets | async" [value]="asset">
                       <div class="asset-option">
                         <div class="asset-primary">
                           <strong>{{ asset.name }}</strong>
                           <mat-chip [class]="'status-' + asset.status" class="status-chip">
                             {{ getAssetStatusLabel(asset.status) }}
                           </mat-chip>
                         </div>
                         <div class="asset-secondary">
                           {{ asset.brand }} {{ asset.model }} - S/N: {{ asset.serialNumber }}
                         </div>
                         <div class="asset-location">
                           <mat-icon>location_on</mat-icon>
                           {{ asset.location }}
                         </div>
                       </div>
                     </mat-option>
                   </mat-autocomplete>
                   <mat-error *ngIf="assetStepForm.get('selectedAsset')?.hasError('required')">
                     Debes seleccionar un equipo
                   </mat-error>
                 </mat-form-field>
               </div>

               <!-- Vista previa del equipo seleccionado -->
               <div *ngIf="selectedAsset" class="selected-asset-preview">
                 <mat-divider></mat-divider>
                 <h4>Equipo Seleccionado</h4>
                 <div class="asset-details">
                   <div class="asset-info-grid">
                     <div class="info-item">
                       <label>Nombre:</label>
                       <span>{{ selectedAsset.name }}</span>
                     </div>
                     <div class="info-item">
                       <label>Tipo:</label>
                       <span>{{ getAssetTypeLabel(selectedAsset.type) }}</span>
                     </div>
                     <div class="info-item">
                       <label>Marca/Modelo:</label>
                       <span>{{ selectedAsset.brand }} {{ selectedAsset.model }}</span>
                     </div>
                     <div class="info-item">
                       <label>Ubicación:</label>
                       <span>{{ selectedAsset.location }}</span>
                     </div>
                   </div>
                 </div>
               </div>
             </form>
           </mat-card-content>

           <mat-card-actions align="end">
             <button mat-raised-button color="primary"
                     [disabled]="!selectedAsset"
                     matStepperNext>
               Siguiente
             </button>
           </mat-card-actions>
         </mat-card>
       </mat-step>

       <!-- Paso 2: Información del Usuario -->
       <mat-step [stepControl]="borrowerStepForm" label="Información del Usuario">
         <mat-card class="step-card">
           <mat-card-header>
             <mat-card-title>
               <mat-icon>person</mat-icon>
               Información del Usuario
             </mat-card-title>
             <mat-card-subtitle>Datos de la persona que recibirá el equipo</mat-card-subtitle>
           </mat-card-header>

           <mat-card-content>
             <form [formGroup]="borrowerStepForm">
               <div class="form-row">
                 <mat-form-field appearance="outline" class="full-width">
                   <mat-label>Nombre completo *</mat-label>
                   <input matInput formControlName="borrowerName"
                          placeholder="Ej: Juan Carlos Pérez">
                   <mat-icon matSuffix>person</mat-icon>
                   <mat-error *ngIf="borrowerStepForm.get('borrowerName')?.hasError('required')">
                     El nombre es requerido
                   </mat-error>
                 </mat-form-field>
               </div>

               <div class="form-row">
                 <mat-form-field appearance="outline" class="half-width">
                   <mat-label>Correo electrónico *</mat-label>
                   <input matInput formControlName="borrowerEmail" type="email"
                          placeholder="usuario@ejemplo.com">
                   <mat-icon matSuffix>email</mat-icon>
                   <mat-error *ngIf="borrowerStepForm.get('borrowerEmail')?.hasError('required')">
                     El correo es requerido
                   </mat-error>
                   <mat-error *ngIf="borrowerStepForm.get('borrowerEmail')?.hasError('email')">
                     Formato de correo inválido
                   </mat-error>
                 </mat-form-field>

                 <mat-form-field appearance="outline" class="half-width">
                   <mat-label>Teléfono</mat-label>
                   <input matInput formControlName="borrowerPhone"
                          placeholder="Ej: +502 1234-5678">
                   <mat-icon matSuffix>phone</mat-icon>
                 </mat-form-field>
               </div>
             </form>
           </mat-card-content>

           <mat-card-actions align="end">
             <button mat-button matStepperPrevious>
               Anterior
             </button>
             <button mat-raised-button color="primary"
                     [disabled]="borrowerStepForm.invalid"
                     matStepperNext>
               Siguiente
             </button>
           </mat-card-actions>
         </mat-card>
       </mat-step>

       <!-- Paso 3: Detalles del Préstamo -->
       <mat-step [stepControl]="loanDetailsForm" label="Detalles del Préstamo">
         <mat-card class="step-card">
           <mat-card-header>
             <mat-card-title>
               <mat-icon>schedule</mat-icon>
               Detalles del Préstamo
             </mat-card-title>
             <mat-card-subtitle>Fechas y condiciones del préstamo</mat-card-subtitle>
           </mat-card-header>

           <mat-card-content>
             <form [formGroup]="loanDetailsForm">
               <div class="form-row">
                 <mat-form-field appearance="outline" class="half-width">
                   <mat-label>Fecha de préstamo</mat-label>
                   <input matInput [matDatepicker]="loanDatePicker"
                          formControlName="loanDate" readonly>
                   <mat-datepicker-toggle matIconSuffix [for]="loanDatePicker"></mat-datepicker-toggle>
                   <mat-datepicker #loanDatePicker></mat-datepicker>
                 </mat-form-field>

                 <mat-form-field appearance="outline" class="half-width">
                   <mat-label>Fecha esperada de devolución *</mat-label>
                   <input matInput [matDatepicker]="returnDatePicker"
                          formControlName="expectedReturnDate">
                   <mat-datepicker-toggle matIconSuffix [for]="returnDatePicker"></mat-datepicker-toggle>
                   <mat-datepicker #returnDatePicker></mat-datepicker>
                   <mat-error *ngIf="loanDetailsForm.get('expectedReturnDate')?.hasError('required')">
                     La fecha de devolución es requerida
                   </mat-error>
                 </mat-form-field>
               </div>

               <div class="form-row">
                 <mat-form-field appearance="outline" class="full-width">
                   <mat-label>Notas adicionales</mat-label>
                   <textarea matInput formControlName="notes" rows="3"
                             placeholder="Información adicional sobre el préstamo, condiciones especiales, etc."></textarea>
                   <mat-icon matSuffix>notes</mat-icon>
                 </mat-form-field>
               </div>

               <!-- Duración calculada -->
               <div *ngIf="calculatedDuration" class="duration-info">
                 <mat-icon>info</mat-icon>
                 <span>Duración estimada: {{ calculatedDuration }} días</span>
               </div>
             </form>
           </mat-card-content>

           <mat-card-actions align="end">
             <button mat-button matStepperPrevious>
               Anterior
             </button>
             <button mat-raised-button color="primary"
                     [disabled]="loanDetailsForm.invalid"
                     matStepperNext>
               Revisar
             </button>
           </mat-card-actions>
         </mat-card>
       </mat-step>

       <!-- Paso 4: Confirmación -->
       <mat-step label="Confirmación">
         <mat-card class="step-card">
           <mat-card-header>
             <mat-card-title>
               <mat-icon>check_circle</mat-icon>
               Confirmar Préstamo
             </mat-card-title>
             <mat-card-subtitle>Revisa la información antes de crear el préstamo</mat-card-subtitle>
           </mat-card-header>

           <mat-card-content>
             <div class="summary-section">
               <h4>Resumen del Préstamo</h4>

               <div class="summary-grid">
                 <div class="summary-item">
                   <label>Equipo:</label>
                   <span>{{ selectedAsset?.name }}</span>
                 </div>
                 <div class="summary-item">
                   <label>Usuario:</label>
                   <span>{{ borrowerStepForm.get('borrowerName')?.value }}</span>
                 </div>
                 <div class="summary-item">
                   <label>Email:</label>
                   <span>{{ borrowerStepForm.get('borrowerEmail')?.value }}</span>
                 </div>
                 <div class="summary-item">
                   <label>Fecha de devolución:</label>
                   <span>{{ formatDate(loanDetailsForm.get('expectedReturnDate')?.value) }}</span>
                 </div>
               </div>
             </div>
           </mat-card-content>

           <mat-card-actions align="end">
             <button mat-button matStepperPrevious>
               Anterior
             </button>
             <button mat-raised-button color="primary"
                     [disabled]="isLoading"
                     (click)="createLoan()">
               <mat-spinner diameter="20" *ngIf="isLoading"></mat-spinner>
               {{ isLoading ? 'Creando...' : 'Crear Préstamo' }}
             </button>
           </mat-card-actions>
         </mat-card>
       </mat-step>
     </mat-horizontal-stepper>
   </div>
 `,
 styles: [`
   .loan-form-container {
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

   .step-card {
     margin: 16px 0;
     min-height: 400px;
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

   .asset-option {
     padding: 8px 0;
   }

   .asset-primary {
     display: flex;
     align-items: center;
     gap: 8px;
     margin-bottom: 4px;
   }

   .asset-secondary {
     font-size: 14px;
     color: #666;
     margin-bottom: 4px;
   }

   .asset-location {
     display: flex;
     align-items: center;
     gap: 4px;
     font-size: 12px;
     color: #999;
   }

   .asset-location mat-icon {
     font-size: 16px;
     width: 16px;
     height: 16px;
   }

   .status-chip {
     font-size: 11px;
     height: 20px;
     line-height: 20px;
   }

   .status-available {
     background-color: #e8f5e8;
     color: #2e7d32;
   }

   .selected-asset-preview {
     margin-top: 24px;
     padding-top: 16px;
   }

   .asset-info-grid {
     display: grid;
     grid-template-columns: 1fr 1fr;
     gap: 16px;
     margin-top: 16px;
   }

   .info-item {
     display: flex;
     flex-direction: column;
     gap: 4px;
   }

   .info-item label {
     font-weight: 500;
     color: #666;
     font-size: 12px;
   }

   .duration-info {
     display: flex;
     align-items: center;
     gap: 8px;
     margin-top: 16px;
     padding: 12px;
     background-color: #f5f5f5;
     border-radius: 4px;
     color: #666;
   }

   .summary-section h4 {
     margin: 0 0 16px 0;
     color: #1976d2;
   }

   .summary-grid {
     display: grid;
     grid-template-columns: 1fr 1fr;
     gap: 16px;
   }

   .summary-item {
     display: flex;
     flex-direction: column;
     gap: 4px;
   }

   .summary-item label {
     font-weight: 500;
     color: #666;
     font-size: 14px;
   }

   .summary-item span {
     font-size: 16px;
   }

   mat-spinner {
     margin-right: 8px;
   }

   @media (max-width: 768px) {
     .loan-form-container {
       padding: 16px;
     }

     .form-row {
       flex-direction: column;
       gap: 8px;
     }

     .half-width {
       width: 100%;
     }

     .asset-info-grid,
     .summary-grid {
       grid-template-columns: 1fr;
     }
   }
 `]
})
export class LoanNewPage implements OnInit {
 assetStepForm: FormGroup;
 borrowerStepForm: FormGroup;
 loanDetailsForm: FormGroup;

 availableAssets: AssetOption[] = [];
 filteredAssets: Observable<AssetOption[]>;
 selectedAsset: AssetOption | null = null;
 isLoading = false;
 calculatedDuration = 0;

 constructor(
   private fb: FormBuilder,
   private loansApi: LoansApiService,
   private assetsApi: AssetsApiService,
   private router: Router,
   private snackBar: MatSnackBar
 ) {
   this.assetStepForm = this.fb.group({
     selectedAsset: ['', Validators.required]
   });

   this.borrowerStepForm = this.fb.group({
     borrowerName: ['', [Validators.required, Validators.minLength(2)]],
     borrowerEmail: ['', [Validators.required, Validators.email]],
     borrowerPhone: ['']
   });

   this.loanDetailsForm = this.fb.group({
     loanDate: [new Date()],
     expectedReturnDate: ['', Validators.required],
     notes: ['']
   });

   this.filteredAssets = this.assetStepForm.get('selectedAsset')!.valueChanges.pipe(
     startWith(''),
     map(value => this._filterAssets(value))
   );
 }

 ngOnInit(): void {
   this.loadAvailableAssets();
   this.setupDateCalculation();
 }

 private loadAvailableAssets(): void {
   this.assetsApi.getAssets({ status: 'available' }).subscribe({
     next: (response) => {
       this.availableAssets = response.assets.map(asset => ({
         id: asset.id,
         name: asset.name,
         type: asset.type,
         brand: asset.brand,
         model: asset.model,
         serialNumber: asset.serialNumber,
         location: asset.location,
         status: asset.status
       }));
     },
     error: (error) => {
       console.error('Error loading assets:', error);
       this.snackBar.open('Error al cargar los equipos disponibles', 'Cerrar', { duration: 3000 });
     }
   });
 }

 private setupDateCalculation(): void {
   this.loanDetailsForm.get('expectedReturnDate')?.valueChanges.subscribe(value => {
     if (value) {
       const loanDate = this.loanDetailsForm.get('loanDate')?.value || new Date();
       const returnDate = new Date(value);
       const diffTime = returnDate.getTime() - loanDate.getTime();
       this.calculatedDuration = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
     }
   });
 }

 private _filterAssets(value: string | AssetOption): AssetOption[] {
   if (typeof value === 'object') {
     return this.availableAssets;
   }

   const filterValue = value.toLowerCase();
   return this.availableAssets.filter(asset =>
     asset.name.toLowerCase().includes(filterValue) ||
     asset.brand.toLowerCase().includes(filterValue) ||
     asset.model.toLowerCase().includes(filterValue) ||
     asset.serialNumber.toLowerCase().includes(filterValue)
   );
 }

 displayAssetFn(asset: AssetOption): string {
   return asset ? `${asset.name} - ${asset.brand} ${asset.model}` : '';
 }

 onAssetSelected(event: any): void {
   this.selectedAsset = event.option.value;
 }

 getAssetStatusLabel(status: string): string {
   const labels: { [key: string]: string } = {
     'available': 'Disponible',
     'loaned': 'Prestado',
     'maintenance': 'Mantenimiento',
     'retired': 'Retirado'
   };
   return labels[status] || status;
 }

 getAssetTypeLabel(type: string): string {
   const labels: { [key: string]: string } = {
     'laptop': 'Laptop',
     'desktop': 'Desktop',
     'tablet': 'Tablet',
     'projector': 'Proyector',
     'camera': 'Cámara',
     'other': 'Otro'
   };
   return labels[type] || type;
 }

 formatDate(date: Date): string {
   return date ? new Date(date).toLocaleDateString('es-GT') : '';
 }

 createLoan(): void {
   if (this.selectedAsset && this.borrowerStepForm.valid && this.loanDetailsForm.valid) {
     this.isLoading = true;

     const loanData: CreateLoanRequest = {
       assetId: this.selectedAsset.id,
       borrowerName: this.borrowerStepForm.get('borrowerName')?.value,
       borrowerEmail: this.borrowerStepForm.get('borrowerEmail')?.value,
       borrowerPhone: this.borrowerStepForm.get('borrowerPhone')?.value || undefined,
       expectedReturnDate: this.loanDetailsForm.get('expectedReturnDate')?.value.toISOString().split('T')[0],
       notes: this.loanDetailsForm.get('notes')?.value || undefined
     };

     this.loansApi.createLoan(loanData).subscribe({
       next: (loan) => {
         this.snackBar.open('Préstamo creado exitosamente', 'Cerrar', { duration: 3000 });
         this.router.navigate(['/loans', loan.id]);
       },
       error: (error) => {
         console.error('Error creating loan:', error);
         this.snackBar.open('Error al crear el préstamo', 'Cerrar', { duration: 3000 });
         this.isLoading = false;
       }
     });
   }
 }

 goBack(): void {
   this.router.navigate(['/loans']);
 }
}
