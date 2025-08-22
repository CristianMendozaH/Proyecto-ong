// PATH: frontend/src/app/features/assets/pages/assets-list.page.ts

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
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { AssetsApiService, Asset } from '../services/assets.api';

@Component({
 selector: 'app-assets-list',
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
   MatProgressSpinnerModule
 ],
 template: `
   <div class="assets-container">
     <div class="header">
       <h1>Gestión de Equipos</h1>
       <button mat-raised-button color="primary" (click)="navigateToCreate()">
         <mat-icon>add</mat-icon>
         Nuevo Equipo
       </button>
     </div>

     <!-- Filtros y búsqueda -->
     <div class="filters-section">
       <mat-form-field appearance="outline" class="search-field">
         <mat-label>Buscar equipos...</mat-label>
         <input matInput [formControl]="searchControl" placeholder="Nombre, marca, modelo, serie">
         <mat-icon matSuffix>search</mat-icon>
       </mat-form-field>

       <mat-form-field appearance="outline" class="filter-field">
         <mat-label>Estado</mat-label>
         <mat-select [formControl]="statusFilter" multiple>
           <mat-option value="available">Disponible</mat-option>
           <mat-option value="loaned">Prestado</mat-option>
           <mat-option value="maintenance">Mantenimiento</mat-option>
           <mat-option value="retired">Retirado</mat-option>
         </mat-select>
       </mat-form-field>

       <mat-form-field appearance="outline" class="filter-field">
         <mat-label>Tipo</mat-label>
         <mat-select [formControl]="typeFilter">
           <mat-option value="">Todos</mat-option>
           <mat-option value="laptop">Laptop</mat-option>
           <mat-option value="desktop">Desktop</mat-option>
           <mat-option value="tablet">Tablet</mat-option>
           <mat-option value="projector">Proyector</mat-option>
           <mat-option value="camera">Cámara</mat-option>
           <mat-option value="other">Otro</mat-option>
         </mat-select>
       </mat-form-field>

       <button mat-icon-button (click)="clearFilters()" matTooltip="Limpiar filtros">
         <mat-icon>clear</mat-icon>
       </button>
     </div>

     <!-- Tabla de equipos -->
     <div class="table-container">
       <mat-table [dataSource]="dataSource" matSort class="assets-table">

         <!-- Columna de nombre -->
         <ng-container matColumnDef="name">
           <mat-header-cell *matHeaderCellDef mat-sort-header>Nombre</mat-header-cell>
           <mat-cell *matCellDef="let asset">
             <div class="asset-name">
               <strong>{{ asset.name }}</strong>
               <small>{{ asset.brand }} {{ asset.model }}</small>
             </div>
           </mat-cell>
         </ng-container>

         <!-- Columna de tipo -->
         <ng-container matColumnDef="type">
           <mat-header-cell *matHeaderCellDef mat-sort-header>Tipo</mat-header-cell>
           <mat-cell *matCellDef="let asset">
             <mat-chip-set>
               <mat-chip>{{ getTypeLabel(asset.type) }}</mat-chip>
             </mat-chip-set>
           </mat-cell>
         </ng-container>

         <!-- Columna de número de serie -->
         <ng-container matColumnDef="serialNumber">
           <mat-header-cell *matHeaderCellDef>Número de Serie</mat-header-cell>
           <mat-cell *matCellDef="let asset">{{ asset.serialNumber }}</mat-cell>
         </ng-container>

         <!-- Columna de estado -->
         <ng-container matColumnDef="status">
           <mat-header-cell *matHeaderCellDef mat-sort-header>Estado</mat-header-cell>
           <mat-cell *matCellDef="let asset">
             <mat-chip-set>
               <mat-chip [class]="'status-' + asset.status">
                 {{ getStatusLabel(asset.status) }}
               </mat-chip>
             </mat-chip-set>
           </mat-cell>
         </ng-container>

         <!-- Columna de condición -->
         <ng-container matColumnDef="condition">
           <mat-header-cell *matHeaderCellDef mat-sort-header>Condición</mat-header-cell>
           <mat-cell *matCellDef="let asset">
             <span [class]="'condition-' + asset.condition">
               {{ getConditionLabel(asset.condition) }}
             </span>
           </mat-cell>
         </ng-container>

         <!-- Columna de ubicación -->
         <ng-container matColumnDef="location">
           <mat-header-cell *matHeaderCellDef mat-sort-header>Ubicación</mat-header-cell>
           <mat-cell *matCellDef="let asset">{{ asset.location }}</mat-cell>
         </ng-container>

         <!-- Columna de acciones -->
         <ng-container matColumnDef="actions">
           <mat-header-cell *matHeaderCellDef>Acciones</mat-header-cell>
           <mat-cell *matCellDef="let asset">
             <button mat-icon-button [matMenuTriggerFor]="actionsMenu">
               <mat-icon>more_vert</mat-icon>
             </button>
             <mat-menu #actionsMenu="matMenu">
               <button mat-menu-item (click)="viewAsset(asset.id)">
                 <mat-icon>visibility</mat-icon>
                 <span>Ver detalles</span>
               </button>
               <button mat-menu-item (click)="editAsset(asset.id)">
                 <mat-icon>edit</mat-icon>
                 <span>Editar</span>
               </button>
               <button mat-menu-item (click)="generateQR(asset.id)">
                 <mat-icon>qr_code</mat-icon>
                 <span>Generar QR</span>
               </button>
               <mat-divider></mat-divider>
               <button mat-menu-item (click)="deleteAsset(asset)" class="delete-action">
                 <mat-icon>delete</mat-icon>
                 <span>Eliminar</span>
               </button>
             </mat-menu>
           </mat-cell>
         </ng-container>

         <mat-header-row *matHeaderRowDef="displayedColumns"></mat-header-row>
         <mat-row *matRowDef="let row; columns: displayedColumns;"></mat-row>
       </mat-table>

       <!-- Loading spinner -->
       <div *ngIf="isLoading" class="loading-container">
         <mat-spinner></mat-spinner>
       </div>

       <!-- Empty state -->
       <div *ngIf="!isLoading && dataSource.data.length === 0" class="empty-state">
         <mat-icon>devices</mat-icon>
         <h3>No se encontraron equipos</h3>
         <p>Intenta ajustar los filtros o agregar un nuevo equipo</p>
         <button mat-raised-button color="primary" (click)="navigateToCreate()">
           Agregar primer equipo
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
   .assets-container {
     padding: 20px;
     max-width: 1200px;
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
     margin-bottom: 24px;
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

   .assets-table {
     width: 100%;
     background: white;
     border-radius: 8px;
     overflow: hidden;
     box-shadow: 0 2px 4px rgba(0,0,0,0.1);
   }

   .asset-name {
     display: flex;
     flex-direction: column;
     gap: 4px;
   }

   .asset-name small {
     color: #666;
     font-size: 12px;
   }

   .status-available { background-color: #e8f5e8; color: #2e7d32; }
   .status-loaned { background-color: #fff3e0; color: #f57c00; }
   .status-maintenance { background-color: #fce4ec; color: #c2185b; }
   .status-retired { background-color: #f5f5f5; color: #616161; }

   .condition-excellent { color: #2e7d32; font-weight: 500; }
   .condition-good { color: #388e3c; }
   .condition-fair { color: #f57c00; }
   .condition-poor { color: #d32f2f; }

   .delete-action {
     color: #d32f2f;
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
     .assets-container {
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
export class AssetsListPage implements OnInit {
 @ViewChild(MatPaginator) paginator!: MatPaginator;

 displayedColumns: string[] = ['name', 'type', 'serialNumber', 'status', 'condition', 'location', 'actions'];
 dataSource = new MatTableDataSource<Asset>([]);

 searchControl = new FormControl('');
 statusFilter = new FormControl<string[]>([]);
 typeFilter = new FormControl('');

 isLoading = false;
 totalItems = 0;
 pageSize = 10;
 currentPage = 0;

 constructor(
   private assetsApi: AssetsApiService,
   private router: Router,
   private snackBar: MatSnackBar,
   private dialog: MatDialog
 ) {}

 ngOnInit(): void {
   this.setupFilters();
   this.loadAssets();
 }

 private setupFilters(): void {
   // Búsqueda con debounce
   this.searchControl.valueChanges
     .pipe(debounceTime(300), distinctUntilChanged())
     .subscribe(() => this.loadAssets());

   // Filtros de estado y tipo
   this.statusFilter.valueChanges.subscribe(() => this.loadAssets());
   this.typeFilter.valueChanges.subscribe(() => this.loadAssets());
 }

 loadAssets(): void {
   this.isLoading = true;

   const params = {
     page: this.currentPage + 1,
     limit: this.pageSize,
     search: this.searchControl.value || undefined,
     status: this.statusFilter.value?.join(',') || undefined,
     type: this.typeFilter.value || undefined
   };

   this.assetsApi.getAssets(params).subscribe({
     next: (response) => {
       this.dataSource.data = response.assets;
       this.totalItems = response.total;
       this.isLoading = false;
     },
     error: (error) => {
       console.error('Error loading assets:', error);
       this.snackBar.open('Error al cargar los equipos', 'Cerrar', { duration: 3000 });
       this.isLoading = false;
     }
   });
 }

 onPageChange(event: PageEvent): void {
   this.currentPage = event.pageIndex;
   this.pageSize = event.pageSize;
   this.loadAssets();
 }

 clearFilters(): void {
   this.searchControl.setValue('');
   this.statusFilter.setValue([]);
   this.typeFilter.setValue('');
 }

 navigateToCreate(): void {
   this.router.navigate(['/assets/new']);
 }

 viewAsset(id: string): void {
   this.router.navigate(['/assets', id]);
 }

 editAsset(id: string): void {
   this.router.navigate(['/assets', id, 'edit']);
 }

 generateQR(assetId: string): void {
   this.assetsApi.generateQR(assetId).subscribe({
     next: (response) => {
       this.snackBar.open('Código QR generado exitosamente', 'Cerrar', { duration: 3000 });
       // Aquí podrías abrir un modal para mostrar el QR
     },
     error: (error) => {
       this.snackBar.open('Error al generar código QR', 'Cerrar', { duration: 3000 });
     }
   });
 }

 deleteAsset(asset: Asset): void {
   if (confirm(`¿Estás seguro de eliminar el equipo "${asset.name}"?`)) {
     this.assetsApi.deleteAsset(asset.id).subscribe({
       next: () => {
         this.snackBar.open('Equipo eliminado exitosamente', 'Cerrar', { duration: 3000 });
         this.loadAssets();
       },
       error: (error) => {
         this.snackBar.open('Error al eliminar el equipo', 'Cerrar', { duration: 3000 });
       }
     });
   }
 }

 getTypeLabel(type: string): string {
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

 getStatusLabel(status: string): string {
   const labels: { [key: string]: string } = {
     'available': 'Disponible',
     'loaned': 'Prestado',
     'maintenance': 'Mantenimiento',
     'retired': 'Retirado'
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
}
