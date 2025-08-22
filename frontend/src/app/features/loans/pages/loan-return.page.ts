// PATH: frontend/src/app/features/loans/pages/loan-return.page.ts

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
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chip';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatRadioModule } from '@angular/material/radio';
import { MatStepperModule } from '@angular/material/stepper';
import { LoansApiService, Loan, ReturnLoanRequest } from '../services/loans.api';

@Component({
 selector: 'app-loan-return',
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
   MatDividerModule,
   MatChipsModule,
   MatCheckboxModule,
   MatRadioModule,
   MatStepperModule
 ],
 template: `
   <div class="return-form-container">
     <mat-toolbar class="form-toolbar">
       <button mat-icon-button (click)="goBack()">
         <mat-icon>arrow_back</mat-icon>
       </button>
       <span>Registrar Devolución</span>
       <span class="spacer"></span>
       <button mat-icon-button matTooltip="Escanear QR" (click)="scanQR()">
         <mat-icon>qr_code_scanner</mat-icon>
       </button>
     </mat-toolbar>

     <div *ngIf="isLoadingLoan" class="loading-container">
       <mat-spinner></mat-spinner>
       <p>Cargando información del préstamo...</p>
     </div>

     <div *ngIf="!isLoadingLoan && currentLoan" class="content">
       <!-- Información del préstamo -->
       <mat-card class="loan-info-card">
         <mat-card-header>
           <mat-card-title>
             <mat-icon>info</mat-icon>
             Información del Préstamo
           </mat-card-title>
           <mat-card-subtitle>
             Préstamo #{{ currentLoan.id.substring(0, 8) }}
           </mat-card-subtitle>
         </mat-card-header>

         <mat-card-content>
           <div class="loan-details-grid">
             <div class="detail-section">
               <h4>
                 <mat-icon>devices</mat-icon>
                 Equipo
               </h4>
               <div class="detail-info">
                 <p><strong>{{ currentLoan.asset.name }}</strong></p>
                 <p>{{ currentLoan.asset.brand }} {{ currentLoan.asset.model }}</p>
                 <p>S/N: {{ currentLoan.asset.serialNumber }}</p>
               </div>
             </div>

             <div class="detail-section">
               <h4>
                 <mat-icon>person</mat-icon>
                 Usuario
               </h4>
               <div class="detail-info">
                 <p><strong>{{ currentLoan.borrowerName }}</strong></p>
                 <p>{{ currentLoan.borrowerEmail }}</p>
                 <p *ngIf="currentLoan.borrowerPhone">{{ currentLoan.borrowerPhone }}</p>
               </div>
             </div>

             <div class="detail-section">
               <h4>
                 <mat-icon>schedule</mat-icon>
                 Fechas
               </h4>
               <div class="detail-info">
                 <p>Prestado: {{ formatDate(currentLoan.loanDate) }}</p>
                 <p>Esperado: {{ formatDate(currentLoan.expectedReturnDate) }}</p>
                 <p class="duration-text">
                   Duración: {{ calculateDuration() }} días
                 </p>
               </div>
             </div>

             <div class="detail-section">
               <h4>
                 <mat-icon>flag</mat-icon>
                 Estado
               </h4>
               <div class="detail-info">
                 <mat-chip [class]="'status-' + currentLoan.status">
                   {{ getStatusLabel(currentLoan.status) }}
                 </mat-chip>
                 <p *ngIf="isOverdue()" class="overdue-warning">
                   <mat-icon>warning</mat-icon>
                   Vencido por {{ getOverdueDays() }} días
                 </p>
               </div>
             </div>
           </div>

           <mat-divider class="section-divider"></mat-divider>

           <!-- Notas del préstamo original -->
           <div *ngIf="currentLoan.notes" class="original-notes">
             <h4>
               <mat-icon>note</mat-icon>
               Notas del Préstamo
             </h4>
             <p>{{ currentLoan.notes }}</p>
           </div>
         </mat-card-content>
       </mat-card>

       <!-- Formulario de devolución -->
       <mat-horizontal-stepper #stepper linear>
         <!-- Paso 1: Inspección del equipo -->
         <mat-step [stepControl]="inspectionForm" label="Inspección del Equipo">
           <mat-card class="step-card">
             <mat-card-header>
               <mat-card-title>
                 <mat-icon>search</mat-icon>
                 Inspección del Equipo
               </mat-card-title>
               <mat-card-subtitle>Revisa el estado físico y funcional del equipo</mat-card-subtitle>
             </mat-card-header>

             <mat-card-content>
               <form [formGroup]="inspectionForm">
                 <div class="form-section">
                   <h4>Estado Físico del Equipo</h4>

                   <mat-form-field appearance="outline" class="full-width">
                     <mat-label>Condición general *</mat-label>
                     <mat-select formControlName="assetCondition">
                       <mat-option value="excellent">
                         <div class="condition-option">
                           <span class="condition-dot excellent"></span>
                           <div>
                             <strong>Excelente</strong>
                             <small>Sin daños visibles, funcionamiento perfecto</small>
                           </div>
                         </div>
                       </mat-option>
                       <mat-option value="good">
                         <div class="condition-option">
                           <span class="condition-dot good"></span>
                           <div>
                             <strong>Bueno</strong>
                             <small>Desgaste mínimo, funcionamiento normal</small>
                           </div>
                         </div>
                       </mat-option>
                       <mat-option value="fair">
                         <div class="condition-option">
                           <span class="condition-dot fair"></span>
                           <div>
                             <strong>Regular</strong>
                             <small>Desgaste visible, funcionamiento aceptable</small>
                           </div>
                         </div>
                       </mat-option>
                       <mat-option value="poor">
                         <div class="condition-option">
                           <span class="condition-dot poor"></span>
                           <div>
                             <strong>Malo</strong>
                             <small>Daños evidentes, funcionamiento comprometido</small>
                           </div>
                         </div>
                       </mat-option>
                     </mat-select>
                     <mat-error *ngIf="inspectionForm.get('assetCondition')?.hasError('required')">
                       Debes evaluar la condición del equipo
                     </mat-error>
                   </mat-form-field>

                   <!-- Checklist de verificación -->
                   <div class="checklist-section">
                     <h5>Lista de Verificación</h5>
                     <div class="checklist-grid">
                       <mat-checkbox formControlName="powerCordIncluded">
                         Cable de poder incluido
                       </mat-checkbox>
                       <mat-checkbox formControlName="accessoriesIncluded">
                         Accesorios completos
                       </mat-checkbox>
                       <mat-checkbox formControlName="softwareIntact">
                         Software intacto
                       </mat-checkbox>
                       <mat-checkbox formControlName="dataCleared">
                         Datos personales eliminados
                       </mat-checkbox>
                     </div>
                   </div>
                 </div>
               </form>
             </mat-card-content>

             <mat-card-actions align="end">
               <button mat-raised-button color="primary"
                       [disabled]="inspectionForm.get('assetCondition')?.invalid"
                       matStepperNext>
                 Siguiente
               </button>
             </mat-card-actions>
           </mat-card>
         </mat-step>

         <!-- Paso 2: Notas y observaciones -->
         <mat-step [stepControl]="notesForm" label="Notas y Observaciones">
           <mat-card class="step-card">
             <mat-card-header>
               <mat-card-title>
                 <mat-icon>note_add</mat-icon>
                 Notas y Observaciones
               </mat-card-title>
               <mat-card-subtitle>Registra cualquier observación relevante</mat-card-subtitle>
             </mat-card-header>

             <mat-card-content>
               <form [formGroup]="notesForm">
                 <div class="form-section">
                   <mat-form-field appearance="outline" class="full-width">
                     <mat-label>Observaciones sobre la devolución</mat-label>
                     <textarea matInput formControlName="returnNotes" rows="4"
                               placeholder="Describe cualquier problema encontrado, daños, o información relevante sobre la devolución..."></textarea>
                     <mat-icon matSuffix>notes</mat-icon>
                   </mat-form-field>

                   <!-- Problemas comunes -->
                   <div class="common-issues">
                     <h5>Problemas Comunes (opcional)</h5>
                     <div class="issues-grid">
                       <mat-checkbox (change)="toggleIssue('screen_damage', $event)">
                         Daño en pantalla
                       </mat-checkbox>
                       <mat-checkbox (change)="toggleIssue('keyboard_issues', $event)">
                         Problemas de teclado
                       </mat-checkbox>
                       <mat-checkbox (change)="toggleIssue('battery_issues', $event)">
                         Problemas de batería
                       </mat-checkbox>
                       <mat-checkbox (change)="toggleIssue('missing_parts', $event)">
                         Partes faltantes
                       </mat-checkbox>
                       <mat-checkbox (change)="toggleIssue('software_issues', $event)">
                         Problemas de software
                       </mat-checkbox>
                       <mat-checkbox (change)="toggleIssue('other', $event)">
                         Otros
                       </mat-checkbox>
                     </div>
                   </div>

                   <!-- Recomendaciones para mantenimiento -->
                   <div *ngIf="needsMaintenance()" class="maintenance-recommendation">
                     <mat-icon>build</mat-icon>
                     <p><strong>Recomendación:</strong> Este equipo podría requerir mantenimiento antes del próximo préstamo.</p>
                   </div>
                 </div>
               </form>
             </mat-card-content>

             <mat-card-actions align="end">
               <button mat-button matStepperPrevious>
                 Anterior
               </button>
               <button mat-raised-button color="primary" matStepperNext>
                 Revisar
               </button>
             </mat-card-actions>
           </mat-card>
         </mat-step>

         <!-- Paso 3: Confirmación -->
         <mat-step label="Confirmación">
           <mat-card class="step-card">
             <mat-card-header>
               <mat-card-title>
                 <mat-icon>check_circle</mat-icon>
                 Confirmar Devolución
               </mat-card-title>
               <mat-card-subtitle>Revisa la información antes de completar la devolución</mat-card-subtitle>
             </mat-card-header>

             <mat-card-content>
               <div class="confirmation-summary">
                 <div class="summary-section">
                   <h4>Resumen de la Devolución</h4>
                   <div class="summary-grid">
                     <div class="summary-item">
                       <label>Equipo:</label>
                       <span>{{ currentLoan?.asset.name }}</span>
                     </div>
                     <div class="summary-item">
                       <label>Usuario:</label>
                       <span>{{ currentLoan?.borrowerName }}</span>
                     </div>
                     <div class="summary-item">
                       <label>Condición:</label>
                       <span>{{ getConditionLabel(inspectionForm.get('assetCondition')?.value) }}</span>
                     </div>
                     <div class="summary-item">
                       <label>Fecha de devolución:</label>
                       <span>{{ formatDate(new Date()) }}</span>
                     </div>
                   </div>
                 </div>

                 <div *ngIf="notesForm.get('returnNotes')?.value" class="summary-section">
                   <h4>Observaciones</h4>
                   <p>{{ notesForm.get('returnNotes')?.value }}</p>
                 </div>

                 <div *ngIf="selectedIssues.length > 0" class="summary-section">
                   <h4>Problemas Reportados</h4>
                   <mat-chip-set>
                     <mat-chip *ngFor="let issue of selectedIssues">{{ getIssueLabel(issue) }}</mat-chip>
                   </mat-chip-set>
                 </div>
               </div>
             </mat-card-content>

             <mat-card-actions align="end">
               <button mat-button matStepperPrevious>
                 Anterior
               </button>
               <button mat-raised-button color="primary"
                       [disabled]="isLoading"
                       (click)="confirmReturn()">
                 <mat-spinner diameter="20" *ngIf="isLoading"></mat-spinner>
                 {{ isLoading ? 'Procesando...' : 'Confirmar Devolución' }}
               </button>
             </mat-card-actions>
           </mat-card>
         </mat-step>
       </mat-horizontal-stepper>
     </div>
   </div>
 `,
 styles: [`
   .return-form-container {
     max-width: 900px;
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

   .loading-container {
     display: flex;
     flex-direction: column;
     align-items: center;
     justify-content: center;
     height: 200px;
     gap: 16px;
   }

   .loan-info-card {
     margin-bottom: 24px;
   }

   .loan-details-grid {
     display: grid;
     grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
     gap: 24px;
     margin-bottom: 16px;
   }

   .detail-section h4 {
     display: flex;
     align-items: center;
     gap: 8px;
     margin: 0 0 12px 0;
     color: #1976d2;
     font-size: 16px;
   }

   .detail-info p {
     margin: 4px 0;
     line-height: 1.4;
   }

   .duration-text {
     color: #666;
     font-size: 14px;
   }

   .overdue-warning {
     display: flex;
     align-items: center;
     gap: 4px;
     color: #d32f2f;
     font-weight: 500;
     margin-top: 8px;
   }

   .section-divider {
     margin: 24px 0;
   }

   .original-notes h4 {
     display: flex;
     align-items: center;
     gap: 8px;
     margin: 0 0 8px 0;
     color: #666;
   }

   .step-card {
     margin: 16px 0;
     min-height: 400px;
   }

   .form-section {
     margin-bottom: 24px;
   }

   .form-section h4,
   .form-section h5 {
     margin: 0 0 16px 0;
     color: #333;
   }

   .full-width {
     width: 100%;
   }

   .condition-option {
     display: flex;
     align-items: center;
     gap: 12px;
   }

   .condition-dot {
     width: 12px;
     height: 12px;
     border-radius: 50%;
   }

   .condition-dot.excellent { background-color: #4caf50; }
   .condition-dot.good { background-color: #8bc34a; }
   .condition-dot.fair { background-color: #ff9800; }
   .condition-dot.poor { background-color: #f44336; }

   .checklist-section,
   .common-issues {
     margin-top: 24px;
   }

   .checklist-grid,
   .issues-grid {
     display: grid;
     grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
     gap: 12px;
     margin-top: 12px;
   }

   .maintenance-recommendation {
     display: flex;
     align-items: center;
     gap: 8px;
     padding: 12px;
     background-color: #fff3e0;
     border-radius: 4px;
     margin-top: 16px;
   }

   .confirmation-summary {
     space-y: 24px;
   }

   .summary-section {
     margin-bottom: 24px;
   }

   .summary-section h4 {
     margin: 0 0 12px 0;
     color: #1976d2;
   }

   .summary-grid {
     display: grid;
     grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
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

   .status-active { background-color: #fff3e0; color: #f57c00; }
   .status-overdue { background-color: #ffebee; color: #d32f2f; }

   mat-spinner {
     margin-right: 8px;
   }

   @media (max-width: 768px) {
     .return-form-container {
       padding: 16px;
     }

     .loan-details-grid {
       grid-template-columns: 1fr;
       gap: 16px;
     }

     .checklist-grid,
     .issues-grid {
       grid-template-columns: 1fr;
     }

     .summary-grid {
       grid-template-columns: 1fr;
     }
   }
 `]
})
export class LoanReturnPage implements OnInit {
 inspectionForm: FormGroup;
 notesForm: FormGroup;

 currentLoan: Loan | null = null;
 isLoadingLoan = false;
 isLoading = false;
 loanId: string | null = null;
 selectedIssues: string[] = [];

 constructor(
   private fb: FormBuilder,
   private loansApi: LoansApiService,
   private router: Router,
   private route: ActivatedRoute,
   private snackBar: MatSnackBar
 ) {
   this.inspectionForm = this.fb.group({
     assetCondition: ['', Validators.required],
     powerCordIncluded: [true],
     accessoriesIncluded: [true],
     softwareIntact: [true],
     dataCleared: [false]
   });

   this.notesForm = this.fb.group({
     returnNotes: ['']
   });
 }

 ngOnInit(): void {
   this.loanId = this.route.snapshot.paramMap.get('id');
   if (this.loanId) {
     this.loadLoan(this.loanId);
   } else {
     this.snackBar.open('ID de préstamo no válido', 'Cerrar', { duration: 3000 });
     this.goBack();
   }
 }

 private loadLoan(id: string): void {
   this.isLoadingLoan = true;

   this.loansApi.getLoanById(id).subscribe({
     next: (loan) => {
       if (loan.status !== 'active') {
         this.snackBar.open('Este préstamo no está activo', 'Cerrar', { duration: 3000 });
         this.goBack();
         return;
       }

       this.currentLoan = loan;
       this.isLoadingLoan = false;
     },
     error: (error) => {
       console.error('Error loading loan:', error);
       this.snackBar.open('Error al cargar el préstamo', 'Cerrar', { duration: 3000 });
       this.goBack();
     }
   });
 }

 toggleIssue(issue: string, event: any): void {
   if (event.checked) {
     this.selectedIssues.push(issue);
   } else {
     this.selectedIssues = this.selectedIssues.filter(i => i !== issue);
   }
 }

 needsMaintenance(): boolean {
   const condition = this.inspectionForm.get('assetCondition')?.value;
   return condition === 'fair' || condition === 'poor' || this.selectedIssues.length > 0;
 }

 scanQR(): void {
   // Implementar funcionalidad de escaneo QR
   this.snackBar.open('Funcionalidad de escaneo QR próximamente', 'Cerrar', { duration: 3000 });
 }

 confirmReturn(): void {
   if (this.inspectionForm.valid && this.currentLoan) {
     this.isLoading = true;

     const returnData: ReturnLoanRequest = {
       assetCondition: this.inspectionForm.get('assetCondition')?.value,
       returnNotes: this.buildReturnNotes()
     };

     this.loansApi.returnLoan(this.currentLoan.id, returnData).subscribe({
       next: (loan) => {
         this.snackBar.open('Devolución registrada exitosamente', 'Cerrar', { duration: 3000 });
         this.router.navigate(['/loans', loan.id]);
       },
       error: (error) => {
         console.error('Error returning loan:', error);
         this.snackBar.open('Error al registrar la devolución', 'Cerrar', { duration: 3000 });
         this.isLoading = false;
       }
     });
   }
 }

 private buildReturnNotes(): string {
   let notes = this.notesForm.get('returnNotes')?.value || '';

   if (this.selectedIssues.length > 0) {
     const issuesText = this.selectedIssues.map(issue => this.getIssueLabel(issue)).join(', ');
     notes += notes ? `\n\nProblemas reportados: ${issuesText}` : `Problemas reportados: ${issuesText}`;
   }

   return notes;
 }

 formatDate(date: string | Date): string {
   return new Date(date).toLocaleDateString('es-GT');
 }

 calculateDuration(): number {
   if (!this.currentLoan) return 0;

   const startDate = new Date(this.currentLoan.loanDate);
   const endDate = new Date();
   const diffTime = endDate.getTime() - startDate.getTime();
   return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
 }

 isOverdue(): boolean {
   if (!this.currentLoan) return false;
   return this.currentLoan.status === 'overdue';
 }

 getOverdueDays(): number {
   if (!this.currentLoan || !this.isOverdue()) return 0;

   const expectedDate = new Date(this.currentLoan.expectedReturnDate);
   const today = new Date();
   const diffTime = today.getTime() - expectedDate.getTime();
   return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
 }

 getStatusLabel(status: string): string {
   const labels: { [key: string]: string } = {
     'active': 'Activo',
     'returned': 'Devuelto',
     'overdue': 'Vencido'
   };
   return labels[status] || status;
 }

 getConditionLabel(condition: string): string {
   const labels: { [key: string]: string } = {
     'excellent': 'Excelente',
     'good': 'Bueno',
     'fair': 'Regular',
     'poor': 'Malo'
   };
   return labels[condition] || condition;
 }

 getIssueLabel(issue: string): string {
   const labels: { [key: string]: string } = {
     'screen_damage': 'Daño en pantalla',
     'keyboard_issues': 'Problemas de teclado',
     'battery_issues': 'Problemas de batería',
     'missing_parts': 'Partes faltantes',
     'software_issues': 'Problemas de software',
     'other': 'Otros'
   };
   return labels[issue] || issue;
 }

 goBack(): void {
   this.router.navigate(['/loans']);
 }
}
