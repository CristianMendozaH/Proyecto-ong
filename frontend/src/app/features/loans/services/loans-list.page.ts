// PATH: frontend/src/app/features/loans/pages/loans-list.page.ts

import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chip';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTooltipModule } from '@angular/material/tooltip';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { LoansApiService, Loan } from '../services/loans.api';

@Component({
 selector: 'app-loans-list',
 standalone: true,
 imports: [
   CommonModule,
   ReactiveFormsModule,
   MatTableModule,
   MatPaginatorModule,
   MatSortModule,
   MatFormFieldModule,
   MatInputModule,
   MatButtonModule,
   MatIconModule,
   MatSelectModule,
   MatChipsModule,
   MatMenuModule,
   MatSnackBarModule,
   MatDialogModule,
   MatProgressSpinnerModule,
   MatTabsModule,
   MatBadgeModule,
   MatTooltipModule
 ],
 template: `
   <div class="loans-container">
     <div class="header">
       <h1>Gestión de Préstamos</h1>
       <button mat-raised-button color="primary" (click)="navigateToCreate()">
         <mat-icon>add</mat-icon>
         Nuevo Préstamo
       </button>
     </div>

     <!-- Tabs para diferentes vistas -->
     <mat-tab-group [(selectedIndex)]="selectedTabIndex" (selectedTabChange)="onTabChange($event)">
       <mat-tab>
         <ng-template mat-tab-label>
           <span matBadge="{{ activeLoansCount }}" matBadgeColor="primary" matBadgeSize="small">
             Activos
           </span>
         </ng-template>
       </mat-tab>
       <mat-tab>
         <ng-template mat-tab-label>
           <span matBadge="{{ overdueLoansCount }}" matBadgeColor="warn" matBadgeSize="small">
             Vencidos
           </span>
         </ng-template>
       </mat-tab>
       <mat-tab label="Devueltos"></mat-tab>
       <mat-tab label="Todos"></mat-tab>
     </mat-tab-group>

     <!-- Filtros y búsqueda -->
     <div class="filters-section">
       <mat-form-field appearance="outline" class="search-field">
         <mat-label>Buscar préstamos...</mat-label>
         <input matInput [formControl]="searchControl"
           placeholder="Nombre del usuario, equipo, email">
         <mat-icon matSuffix>search</mat-icon>
       </mat-form-field>

       <mat-form-field appearance="outline" class="filter-field">
         <mat-label>Estado</mat-label>
         <mat-select [formControl]="statusFilter">
           <mat-option value="">Todos</mat-option>
           <mat-option value="active">Activos</mat-option>
           <mat-option value="returned">Devueltos</mat-option>
           <mat-option value="overdue">Vencidos</mat-option>
         </mat-select>
       </mat-form-field>

       <button mat-icon-button (click)="clearFilters()" matTooltip="Limpiar filtros">
         <mat-icon>clear</mat-icon>
       </button>

       <button mat-icon-button (click)="refreshData()" matTooltip="Actualizar">
         <mat-icon>refresh</mat-icon>
       </button>
     </div>

     <!-- Tabla de préstamos -->
     <div class="table-container">
       <mat-table [dataSource]="dataSource" matSort class="loans-table">

         <!-- Columna de usuario -->
         <ng-container matColumnDef="borrower">
           <mat-header-cell *matHeaderCellDef mat-sort-header>Usuario</mat-header-cell>
           <mat-cell *matCellDef="let loan">
             <div class="borrower-info">
               <strong>{{ loan.borrowerName }}</strong>
               <small>{{ loan.borrowerEmail }}</small>
             </div>
           </mat-cell>
         </ng-container>

         <!-- Columna de equipo -->
         <ng-container matColumnDef="asset">
           <mat-header-cell *matHeaderCellDef mat-sort-header>Equipo</mat-header-cell>
           <mat-cell *matCellDef="let loan">
             <div class="asset-info">
               <strong>{{ loan.asset.name }}</strong>
               <small>{{ loan.asset.brand }} {{ loan.asset.model }}</small>
             </div>
           </mat-cell>
         </ng-container>

         <!-- Columna de fecha de préstamo -->
         <ng-container matColumnDef="loanDate">
           <mat-header-cell *matHeaderCellDef mat-sort-header>Fecha de Préstamo</mat-header-cell>
           <mat-cell *matCellDef="let loan">
             {{ formatDate(loan.loanDate) }}
           </mat-cell>
         </ng-container>

         <!-- Columna de fecha esperada de devolución -->
         <ng-container matColumnDef="expectedReturnDate">
           <mat-header-cell *matHeaderCellDef mat-sort-header>Fecha Esperada</mat-header-cell>
           <mat-cell *matCellDef="let loan">
             <span [class]="getDateClass(loan.expectedReturnDate, loan.status)">
               {{ formatDate(loan.expectedReturnDate) }}
             </span>
           </mat-cell>
         </ng-container>

         <!-- Columna de fecha real de devolución -->
         <ng-container matColumnDef="actualReturnDate">
           <mat-header-cell *matHeaderCellDef>Fecha de Devolución</mat-header-cell>
           <mat-cell *matCellDef="let loan">
             <span *ngIf="loan.actualReturnDate">
               {{ formatDate(loan.actualReturnDate) }}
             </span>
             <span *ngIf="!loan.actualReturnDate" class="pending-return">
               Pendiente
             </span>
           </mat-cell>
         </ng-container>

         <!-- Columna de estado -->
         <ng-container matColumnDef="status">
           <mat-header-cell *matHeaderCellDef mat-sort-header>Estado</mat-header-cell>
           <mat-cell *matCellDef="let loan">
             <mat-chip-set>
               <mat-chip [class]="'status-' + loan.status">
                 <mat-icon *ngIf="loan.status === 'overdue'">warning</mat-icon>
                 {{ getStatusLabel(loan.status) }}
               </mat-chip>
             </mat-chip-set>
           </mat-cell>
         </ng-container>

         <!-- Columna de días -->
         <ng-container matColumnDef="duration">
           <mat-header-cell *matHeaderCellDef>Duración</mat-header-cell>
           <mat-cell *matCellDef="let loan">
             <div class="duration-info">
               <span>{{ getDurationText(loan) }}</span>
             </div>
           </mat-cell>
         </ng-container>

         <!-- Columna de acciones -->
         <ng-container matColumnDef="actions">
           <mat-header-cell *matHeaderCellDef>Acciones</mat-header-cell>
           <mat-cell *matCellDef="let loan">
             <button mat-icon-button [matMenuTriggerFor]="actionsMenu">
               <mat-icon>more_vert</mat-icon>
             </button>
             <mat-menu #actionsMenu="matMenu">
               <button mat-menu-item (click)="viewLoan(loan.id)">
                 <mat-icon>visibility</mat-icon>
                 <span>Ver detalles</span>
               </button>
               <button mat-menu-item *ngIf="loan.status === 'active'" (click)="returnLoan(loan)">
                 <mat-icon>assignment_return</mat-icon>
                 <span>Registrar devolución</span>
               </button>
               <button mat-menu-item *ngIf="loan.status === 'active'" (click)="extendLoan(loan)">
                 <mat-icon>schedule</mat-icon>
                 <span>Extender préstamo</span>
               </button>
               <button mat-menu-item *ngIf="loan.status === 'active'" (click)="sendReminder(loan)">
                 <mat-icon>email</mat-icon>
                 <span>Enviar recordatorio</span>
               </button>
               <mat-divider></mat-divider>
               <button mat-menu-item (click)="editLoan(loan)" [disabled]="loan.status !== 'active'">
                 <mat-icon>edit</mat-icon>
                 <span>Editar</span>
               </button>
             </mat-menu>
           </mat-cell>
         </ng-container>

         <mat-header-row *matHeaderRowDef="displayedColumns"></mat-header-row>
         <mat-row *matRowDef="let row; columns: displayedColumns;"
           [class.overdue-row]="row.status === 'overdue'"></mat-row>
       </mat-table>

       <!-- Loading spinner -->
       <div *ngIf="isLoading" class="loading-container">
         <mat-spinner></mat-spinner>
       </div>

       <!-- Empty state -->
       <div *ngIf="!isLoading && dataSource.data.length === 0" class="empty-state">
         <mat-icon>assignment</mat-icon>
         <h3>No se encontraron préstamos</h3>
         <p>{{ getEmptyStateMessage() }}</p>
         <button mat-raised-button color="primary" (click)="navigateToCreate()">
           Crear primer préstamo
         </button>
       </div>
     </div>

     <!-- Paginación -->
     <mat-paginator
       #paginator
       [length]="totalItems"
       [pageSize]="pageSize"
       [pageSizeOptions]="[10, 25, 50, 100]"
       (page)="onPageChange($event)"
       showFirstLastButtons>
     </mat-paginator>
   </div>
 `,
 styles: [`
   .loans-container {
     padding: 20px;
     max-width: 1400px;
     margin: 0 auto;
   }

   .header {
     display: flex;
     justify-content: space-between;
     align-items: center;
     margin-bottom: 24px;
   }

   .header h1 {
     margin: 0;
     color: #1976d2;
   }

   .filters-section {
     display: flex;
     gap: 16px;
     margin: 24px 0;
     align-items: center;
     flex-wrap: wrap;
   }

   .search-field {
     flex: 1;
     min-width: 300px;
   }

   .filter-field {
     min-width: 150px;
   }

   .table-container {
     position: relative;
     min-height: 400px;
   }

   .loans-table {
     width: 100%;
     background: white;
     border-radius: 8px;
     overflow: hidden;
     box-shadow: 0 2px 4px rgba(0,0,0,0.1);
   }

   .borrower-info,
   .asset-info {
     display: flex;
     flex-direction: column;
     gap: 4px;
   }

   .borrower-info small,
   .asset-info small {
     color: #666;
     font-size: 12px;
   }

   .status-active {
     background-color: #e8f5e8;
     color: #2e7d32;
   }

   .status-returned {
     background-color: #e3f2fd;
     color: #1976d2;
   }

   .status-overdue {
     background-color: #ffebee;
     color: #d32f2f;
   }

   .overdue-row {
     background-color: #fff3e0;
   }

   .date-overdue {
     color: #d32f2f;
     font-weight: 500;
   }

   .date-warning {
     color: #f57c00;
     font-weight: 500;
   }

   .pending-return {
     color: #f57c00;
     font-style: italic;
   }

   .duration-info {
     font-size: 12px;
     color: #666;
   }

   .loading-container {
     display: flex;
     justify-content: center;
     align-items: center;
     height: 200px;
   }

   .empty-state {
     display: flex;
     flex-direction: column;
     align-items: center;
     justify-content: center;
     height: 300px;
     text-align: center;
     color: #666;
   }

   .empty-state mat-icon {
     font-size: 64px;
     width: 64px;
     height: 64px;
     margin-bottom: 16px;
     color: #ccc;
   }

   @media (max-width: 768px) {
     .loans-container {
       padding: 16px;
     }

     .header {
       flex-direction: column;
       gap: 16px;
       align-items: stretch;
     }

     .filters-section {
       flex-direction: column;
     }

     .search-field,
     .filter-field {
       min-width: auto;
       width: 100%;
     }
   }
 `]
})
export class LoansListPage implements OnInit {
 @ViewChild(MatPaginator) paginator!: MatPaginator;

 displayedColumns: string[] = ['borrower', 'asset', 'loanDate', 'expectedReturnDate', 'actualReturnDate', 'status', 'duration', 'actions'];
 dataSource = new MatTableDataSource<Loan>([]);

 searchControl = new FormControl('');
 statusFilter = new FormControl('');

 isLoading = false;
 totalItems = 0;
 pageSize = 10;
 currentPage = 0;
 selectedTabIndex = 0;

 activeLoansCount = 0;
 overdueLoansCount = 0;

 constructor(
   private loansApi: LoansApiService,
   private router: Router,
   private snackBar: MatSnackBar,
   private dialog: MatDialog
 ) {}

 ngOnInit(): void {
   this.setupFilters();
   this.loadLoans();
   this.loadStats();
 }

 private setupFilters(): void {
   this.searchControl.valueChanges
     .pipe(debounceTime(300), distinctUntilChanged())
     .subscribe(() => this.loadLoans());

   this.statusFilter.valueChanges.subscribe(() => this.loadLoans());
 }

 loadLoans(): void {
   this.isLoading = true;

   const params = {
     page: this.currentPage + 1,
     limit: this.pageSize,
     search: this.searchControl.value || undefined,
     status: this.getStatusFromTab(),
     overdue: this.selectedTabIndex === 1 ? true : undefined
   };

   this.loansApi.listLoans(params).subscribe({
     next: (response) => {
       this.dataSource.data = response.loans;
       this.totalItems = response.total;
       this.isLoading = false;
     },
     error: (error) => {
       console.error('Error loading loans:', error);
       this.snackBar.open('Error al cargar los préstamos', 'Cerrar', { duration: 3000 });
       this.isLoading = false;
     }
   });
 }

 private loadStats(): void {
   this.loansApi.getLoanStats().subscribe({
     next: (stats) => {
       this.activeLoansCount = stats.totalActive;
       this.overdueLoansCount = stats.totalOverdue;
     },
     error: (error) => {
       console.error('Error loading loan stats:', error);
     }
   });
 }

 onTabChange(event: any): void {
   this.selectedTabIndex = event.index;
   this.currentPage = 0;
   this.loadLoans();
 }

 private getStatusFromTab(): string | undefined {
   switch (this.selectedTabIndex) {
     case 0: return 'active';
     case 1: return 'overdue';
     case 2: return 'returned';
     default: return undefined;
   }
 }

 onPageChange(event: PageEvent): void {
   this.currentPage = event.pageIndex;
   this.pageSize = event.pageSize;
   this.loadLoans();
 }

 clearFilters(): void {
   this.searchControl.setValue('');
   this.statusFilter.setValue('');
 }

 refreshData(): void {
   this.loadLoans();
   this.loadStats();
 }

 navigateToCreate(): void {
   this.router.navigate(['/loans/new']);
 }

 viewLoan(id: string): void {
   this.router.navigate(['/loans', id]);
 }

 editLoan(loan: Loan): void {
   this.router.navigate(['/loans', loan.id, 'edit']);
 }

 returnLoan(loan: Loan): void {
   // Implementar modal de devolución
   const dialogRef = this.dialog.open(/* ReturnLoanDialog, { data: loan } */);
   // dialogRef.afterClosed().subscribe(result => { ... });

   // Por ahora, implementación simple
   if (confirm(`¿Confirmar devolución del equipo "${loan.asset.name}"?`)) {
     this.loansApi.returnLoan(loan.id).subscribe({
       next: () => {
         this.snackBar.open('Devolución registrada exitosamente', 'Cerrar', { duration: 3000 });
         this.loadLoans();
       },
       error: (error) => {
         this.snackBar.open('Error al registrar la devolución', 'Cerrar', { duration: 3000 });
       }
     });
   }
 }

 extendLoan(loan: Loan): void {
   // Implementar modal para extender préstamo
   const newDate = prompt('Nueva fecha de devolución (YYYY-MM-DD):');
   if (newDate) {
     this.loansApi.extendLoan(loan.id, newDate).subscribe({
       next: () => {
         this.snackBar.open('Préstamo extendido exitosamente', 'Cerrar', { duration: 3000 });
         this.loadLoans();
       },
       error: (error) => {
         this.snackBar.open('Error al extender el préstamo', 'Cerrar', { duration: 3000 });
       }
     });
   }
 }

 sendReminder(loan: Loan): void {
   this.loansApi.sendReturnReminder(loan.id).subscribe({
     next: () => {
       this.snackBar.open('Recordatorio enviado exitosamente', 'Cerrar', { duration: 3000 });
     },
     error: (error) => {
       this.snackBar.open('Error al enviar recordatorio', 'Cerrar', { duration: 3000 });
     }
   });
 }

 formatDate(dateString: string): string {
   return new Date(dateString).toLocaleDateString('es-GT');
 }

 getDateClass(dateString: string, status: string): string {
   if (status === 'returned') return '';

   const date = new Date(dateString);
   const today = new Date();
   const diffDays = Math.ceil((date.getTime() - today.getTime()) / (1000 * 3600 * 24));

   if (diffDays < 0) return 'date-overdue';
   if (diffDays <= 3) return 'date-warning';
   return '';
 }

 getStatusLabel(status: string): string {
   const labels: { [key: string]: string } = {
     'active': 'Activo',
     'returned': 'Devuelto',
     'overdue': 'Vencido'
   };
   return labels[status] || status;
 }

 getDurationText(loan: Loan): string {
   const startDate = new Date(loan.loanDate);
   const endDate = loan.actualReturnDate ? new Date(loan.actualReturnDate) : new Date();
   const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24));

   return `${diffDays} día${diffDays !== 1 ? 's' : ''}`;
 }

 getEmptyStateMessage(): string {
   switch (this.selectedTabIndex) {
     case 0: return 'No hay préstamos activos en este momento';
     case 1: return 'No hay préstamos vencidos';
     case 2: return 'No hay préstamos devueltos';
     default: return 'Intenta ajustar los filtros o crear un nuevo préstamo';
   }
 }
}
