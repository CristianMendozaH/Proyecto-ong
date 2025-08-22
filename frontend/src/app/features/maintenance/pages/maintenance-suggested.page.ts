// PATH: frontend/src/app/features/maintenance/pages/maintenance-suggested.page.ts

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
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { MatExpansionModule } from '@angular/material/expansion';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { MaintenanceApiService, MaintenanceSuggestion } from '../services/maintenance.api';

@Component({
 selector: 'app-maintenance-suggested',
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
   MatCardModule,
   MatTooltipModule,
   MatBadgeModule,
   MatExpansionModule
 ],
 template: `
   <div class="suggestions-container">
     <div class="header">
       <div class="header-content">
         <h1>
           <mat-icon>lightbulb</mat-icon>
           Sugerencias de Mantenimiento Predictivo
         </h1>
         <p class="subtitle">Sistema inteligente de recomendaciones basado en patrones de uso y condición de equipos</p>
       </div>
       <div class="header-actions">
         <button mat-raised-button color="primary" (click)="refreshSuggestions()">
           <mat-icon>refresh</mat-icon>
           Actualizar Sugerencias
         </button>
         <button mat-stroked-button (click)="scheduleAll()">
           <mat-icon>event</mat-icon>
           Programar Todas
         </button>
       </div>
     </div>

     <!-- Estadísticas rápidas -->
     <div class="stats-cards">
       <mat-card class="stat-card critical">
         <mat-card-content>
           <div class="stat-content">
             <mat-icon>priority_high</mat-icon>
             <div class="stat-info">
               <span class="stat-number">{{ criticalCount }}</span>
               <span class="stat-label">Críticas</span>
             </div>
           </div>
         </mat-card-content>
       </mat-card>

       <mat-card class="stat-card high">
         <mat-card-content>
           <div class="stat-content">
             <mat-icon>warning</mat-icon>
             <div class="stat-info">
               <span class="stat-number">{{ highPriorityCount }}</span>
               <span class="stat-label">Alta Prioridad</span>
             </div>
           </div>
         </mat-card-content>
       </mat-card>

       <mat-card class="stat-card medium">
         <mat-card-content>
           <div class="stat-content">
             <mat-icon>info</mat-icon>
             <div class="stat-info">
               <span class="stat-number">{{ mediumPriorityCount }}</span>
               <span class="stat-label">Media Prioridad</span>
             </div>
           </div>
         </mat-card-content>
       </mat-card>

       <mat-card class="stat-card total">
         <mat-card-content>
           <div class="stat-content">
             <mat-icon>assignment</mat-icon>
             <div class="stat-info">
               <span class="stat-number">{{ totalSuggestions }}</span>
               <span class="stat-label">Total</span>
             </div>
           </div>
         </mat-card-content>
       </mat-card>
     </div>

     <!-- Filtros -->
     <div class="filters-section">
       <mat-form-field appearance="outline" class="search-field">
         <mat-label>Buscar equipos...</mat-label>
         <input matInput [formControl]="searchControl"
           placeholder="Nombre del equipo, ubicación">
         <mat-icon matSuffix>search</mat-icon>
       </mat-form-field>

       <mat-form-field appearance="outline" class="filter-field">
         <mat-label>Prioridad</mat-label>
         <mat-select [formControl]="priorityFilter" multiple>
           <mat-option value="critical">Crítica</mat-option>
           <mat-option value="high">Alta</mat-option>
           <mat-option value="medium">Media</mat-option>
           <mat-option value="low">Baja</mat-option>
         </mat-select>
       </mat-form-field>

       <mat-form-field appearance="outline" class="filter-field">
         <mat-label>Tipo de Sugerencia</mat-label>
         <mat-select [formControl]="typeFilter">
           <mat-option value="">Todos</mat-option>
           <mat-option value="scheduled">Programado</mat-option>
           <mat-option value="usage_based">Basado en Uso</mat-option>
           <mat-option value="condition_based">Basado en Condición</mat-option>
           <mat-option value="failure_prediction">Predicción de Fallas</mat-option>
         </mat-select>
       </mat-form-field>

       <button mat-icon-button (click)="clearFilters()" matTooltip="Limpiar filtros">
         <mat-icon>clear</mat-icon>
       </button>
     </div>

     <!-- Lista de sugerencias -->
     <div class="suggestions-list">
       <!-- Loading spinner -->
       <div *ngIf="isLoading" class="loading-container">
         <mat-spinner></mat-spinner>
         <p>Analizando equipos y generando sugerencias...</p>
       </div>

       <!-- Lista de sugerencias agrupadas por prioridad -->
       <div *ngIf="!isLoading && filteredSuggestions.length > 0">
         <mat-expansion-panel
           *ngFor="let group of groupedSuggestions"
           [expanded]="group.priority === 'critical' || group.priority === 'high'"
           class="priority-group">

           <mat-expansion-panel-header>
             <mat-panel-title>
               <mat-icon [class]="'priority-icon ' + group.priority">
                 {{ getPriorityIcon(group.priority) }}
               </mat-icon>
               <span>{{ getPriorityLabel(group.priority) }}</span>
               <mat-chip [class]="'priority-chip ' + group.priority">
                 {{ group.suggestions.length }}
               </mat-chip>
             </mat-panel-title>
           </mat-expansion-panel-header>

           <div class="suggestions-grid">
             <mat-card *ngFor="let suggestion of group.suggestions" class="suggestion-card">
               <mat-card-header>
                 <div mat-card-avatar [class]="'avatar-' + suggestion.priority">
                   <mat-icon>{{ getTypeIcon(suggestion.suggestionType) }}</mat-icon>
                 </div>
                 <mat-card-title>{{ suggestion.assetName }}</mat-card-title>
                 <mat-card-subtitle>
                   {{ suggestion.assetType }} - {{ suggestion.assetLocation }}
                 </mat-card-subtitle>
               </mat-card-header>

               <mat-card-content>
                 <div class="suggestion-info">
                   <div class="info-row">
                     <mat-icon>schedule</mat-icon>
                     <span>{{ formatDate(suggestion.suggestedDate) }}</span>
                   </div>
                   <div class="info-row">
                     <mat-icon>access_time</mat-icon>
                     <span>{{ suggestion.estimatedDuration }}h estimadas</span>
                   </div>
                   <div class="info-row">
                     <mat-icon>label</mat-icon>
                     <span>{{ getTypeLabel(suggestion.suggestionType) }}</span>
                   </div>
                 </div>

                 <div class="suggestion-reason">
                   <h4>Razón:</h4>
                   <p>{{ suggestion.reason }}</p>
                 </div>

                 <div class="suggestion-description">
                   <h4>Descripción:</h4>
                   <p>{{ suggestion.description }}</p>
                 </div>

                 <!-- Métricas de uso si están disponibles -->
                 <div *ngIf="suggestion.usageMetrics" class="usage-metrics">
                   <h4>Métricas de Uso:</h4>
                   <div class="metrics-grid">
                     <div class="metric-item">
                       <span class="metric-label">Días en uso:</span>
                       <span class="metric-value">{{ suggestion.usageMetrics.daysInUse }}</span>
                     </div>
                     <div class="metric-item">
                       <span class="metric-label">Total préstamos:</span>
                       <span class="metric-value">{{ suggestion.usageMetrics.totalLoans }}</span>
                     </div>
                     <div class="metric-item">
                       <span class="metric-label">Uso promedio/mes:</span>
                       <span class="metric-value">{{ suggestion.usageMetrics.averageUsagePerMonth.toFixed(1) }}</span>
                     </div>
                   </div>
                 </div>

                 <!-- Factores de riesgo -->
                 <div *ngIf="suggestion.riskFactors && suggestion.riskFactors.length > 0" class="risk-factors">
                   <h4>Factores de Riesgo:</h4>
                   <mat-chip-set>
                     <mat-chip *ngFor="let risk of suggestion.riskFactors" class="risk-chip">
                       {{ risk }}
                     </mat-chip>
                   </mat-chip-set>
                 </div>

                 <!-- Recomendaciones -->
                 <div *ngIf="suggestion.recommendations && suggestion.recommendations.length > 0" class="recommendations">
                   <h4>Recomendaciones:</h4>
                   <ul>
                     <li *ngFor="let rec of suggestion.recommendations">{{ rec }}</li>
                   </ul>
                 </div>

                 <!-- Último mantenimiento -->
                 <div *ngIf="suggestion.lastMaintenance" class="last-maintenance">
                   <mat-icon>history</mat-icon>
                   <span>Último mantenimiento: {{ formatDate(suggestion.lastMaintenance) }}</span>
                 </div>
               </mat-card-content>

               <mat-card-actions align="end">
                 <button mat-button (click)="viewAssetDetails(suggestion.assetId)">
                   <mat-icon>visibility</mat-icon>
                   Ver Equipo
                 </button>
                 <button mat-button (click)="dismissSuggestion(suggestion)">
                   <mat-icon>cancel</mat-icon>
                   Descartar
                 </button>
                 <button mat-raised-button color="primary"
                   (click)="scheduleMaintenance(suggestion)">
                   <mat-icon>event</mat-icon>
                   Programar
                 </button>
               </mat-card-actions>
             </mat-card>
           </div>
         </mat-expansion-panel>
       </div>

       <!-- Empty state -->
       <div *ngIf="!isLoading && filteredSuggestions.length === 0" class="empty-state">
         <mat-icon>thumb_up</mat-icon>
         <h3>¡Excelente!</h3>
         <p>No hay sugerencias de mantenimiento en este momento. Todos tus equipos están en buen estado.</p>
         <button mat-raised-button color="primary" (click)="refreshSuggestions()">
           <mat-icon>refresh</mat-icon>
           Verificar Nuevamente
         </button>
       </div>
     </div>

     <!-- Paginación -->
     <mat-paginator
       #paginator
       [length]="totalSuggestions"
       [pageSize]="pageSize"
       [pageSizeOptions]="[10, 25, 50]"
       (page)="onPageChange($event)"
       showFirstLastButtons>
     </mat-paginator>
   </div>
 `,
 styles: [`
   .suggestions-container {
     padding: 20px;
     max-width: 1400px;
     margin: 0 auto;
   }

   .header {
     display: flex;
     justify-content: space-between;
     align-items: flex-start;
     margin-bottom: 24px;
     gap: 20px;
   }

   .header-content h1 {
     display: flex;
     align-items: center;
     gap: 12px;
     margin: 0 0 8px 0;
     color: #1976d2;
     font-weight: 400;
   }

   .subtitle {
     color: #666;
     margin: 0;
     font-size: 14px;
     max-width: 600px;
   }

   .header-actions {
     display: flex;
     gap: 12px;
     flex-shrink: 0;
   }

   .stats-cards {
     display: grid;
     grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
     gap: 16px;
     margin-bottom: 24px;
   }

   .stat-card {
     cursor: pointer;
     transition: transform 0.2s ease;
   }

   .stat-card:hover {
     transform: translateY(-2px);
   }

   .stat-content {
     display: flex;
     align-items: center;
     gap: 16px;
   }

   .stat-content mat-icon {
     font-size: 32px;
     width: 32px;
     height: 32px;
   }

   .stat-info {
     display: flex;
     flex-direction: column;
   }

   .stat-number {
     font-size: 24px;
     font-weight: bold;
     line-height: 1;
   }

   .stat-label {
     font-size: 12px;
     color: #666;
     margin-top: 4px;
   }

   .stat-card.critical .stat-content mat-icon { color: #d32f2f; }
   .stat-card.high .stat-content mat-icon { color: #f57c00; }
   .stat-card.medium .stat-content mat-icon { color: #1976d2; }
   .stat-card.total .stat-content mat-icon { color: #388e3c; }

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

   .loading-container {
     display: flex;
     flex-direction: column;
     align-items: center;
     justify-content: center;
     height: 300px;
     gap: 16px;
     color: #666;
   }

   .priority-group {
     margin-bottom: 16px;
   }

   .priority-icon {
     margin-right: 8px;
   }

   .priority-icon.critical { color: #d32f2f; }
   .priority-icon.high { color: #f57c00; }
   .priority-icon.medium { color: #1976d2; }
   .priority-icon.low { color: #388e3c; }

   .priority-chip {
     margin-left: auto;
     font-size: 12px;
   }

   .priority-chip.critical { background-color: #ffebee; color: #d32f2f; }
   .priority-chip.high { background-color: #fff3e0; color: #f57c00; }
   .priority-chip.medium { background-color: #e3f2fd; color: #1976d2; }
   .priority-chip.low { background-color: #e8f5e8; color: #388e3c; }

   .suggestions-grid {
     display: grid;
     grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
     gap: 16px;
     padding: 16px 0;
   }

   .suggestion-card {
     height: fit-content;
   }

   .avatar-critical { background-color: #d32f2f; color: white; }
   .avatar-high { background-color: #f57c00; color: white; }
   .avatar-medium { background-color: #1976d2; color: white; }
   .avatar-low { background-color: #388e3c; color: white; }

   .suggestion-info {
     margin-bottom: 16px;
   }

   .info-row {
     display: flex;
     align-items: center;
     gap: 8px;
     margin-bottom: 8px;
     font-size: 14px;
     color: #666;
   }

   .info-row mat-icon {
     font-size: 16px;
     width: 16px;
     height: 16px;
   }

   .suggestion-reason,
   .suggestion-description {
     margin-bottom: 16px;
   }

   .suggestion-reason h4,
   .suggestion-description h4,
   .usage-metrics h4,
   .risk-factors h4,
   .recommendations h4 {
     margin: 0 0 8px 0;
     font-size: 14px;
     font-weight: 500;
     color: #333;
   }

   .suggestion-reason p,
   .suggestion-description p {
     margin: 0;
     font-size: 14px;
     line-height: 1.4;
     color: #666;
   }

   .usage-metrics {
     margin-bottom: 16px;
   }

   .metrics-grid {
     display: grid;
     grid-template-columns: 1fr 1fr;
     gap: 8px;
   }

   .metric-item {
     display: flex;
     justify-content: space-between;
     font-size: 12px;
   }

   .metric-label {
     color: #666;
   }

   .metric-value {
     font-weight: 500;
   }

   .risk-factors {
     margin-bottom: 16px;
   }

   .risk-chip {
     background-color: #ffebee;
     color: #d32f2f;
     font-size: 11px;
   }

   .recommendations {
     margin-bottom: 16px;
   }

   .recommendations ul {
     margin: 0;
     padding-left: 16px;
     font-size: 14px;
     color: #666;
   }

   .recommendations li {
     margin-bottom: 4px;
   }

   .last-maintenance {
     display: flex;
     align-items: center;
     gap: 8px;
     font-size: 12px;
     color: #999;
     margin-top: 16px;
     padding-top: 16px;
     border-top: 1px solid #eee;
   }

   .last-maintenance mat-icon {
     font-size: 16px;
     width: 16px;
     height: 16px;
   }

   .empty-state {
     display: flex;
     flex-direction: column;
     align-items: center;
     justify-content: center;
     height: 400px;
     text-align: center;
     color: #666;
   }

   .empty-state mat-icon {
     font-size: 80px;
     width: 80px;
     height: 80px;
     margin-bottom: 16px;
     color: #4caf50;
   }

   .empty-state h3 {
     margin: 0 0 8px 0;
     color: #4caf50;
   }

   .empty-state p {
     margin: 0 0 24px 0;
     max-width: 400px;
   }

   @media (max-width: 768px) {
     .suggestions-container {
       padding: 16px;
     }

     .header {
       flex-direction: column;
       align-items: stretch;
     }

     .header-actions {
       justify-content: stretch;
     }

     .stats-cards {
       grid-template-columns: repeat(2, 1fr);
     }

     .filters-section {
       flex-direction: column;
     }

     .search-field,
     .filter-field {
       min-width: auto;
       width: 100%;
     }

     .suggestions-grid {
       grid-template-columns: 1fr;
     }

     .metrics-grid {
       grid-template-columns: 1fr;
     }
   }
 `]
})
export class MaintenanceSuggestedPage implements OnInit {
 @ViewChild(MatPaginator) paginator!: MatPaginator;

 allSuggestions: MaintenanceSuggestion[] = [];
 filteredSuggestions: MaintenanceSuggestion[] = [];
 groupedSuggestions: { priority: string; suggestions: MaintenanceSuggestion[] }[] = [];

 searchControl = new FormControl('');
 priorityFilter = new FormControl<string[]>([]);
 typeFilter = new FormControl('');

 isLoading = false;
 pageSize = 25;
 totalSuggestions = 0;

 // Contadores para estadísticas
 criticalCount = 0;
 highPriorityCount = 0;
 mediumPriorityCount = 0;
 lowPriorityCount = 0;

 constructor(
   private maintenanceApi: MaintenanceApiService,
   private router: Router,
   private snackBar: MatSnackBar,
   private dialog: MatDialog
 ) {}

 ngOnInit(): void {
   this.setupFilters();
   this.loadSuggestions();
 }

 private setupFilters(): void {
   this.searchControl.valueChanges
     .pipe(debounceTime(300), distinctUntilChanged())
     .subscribe(() => this.applyFilters());

   this.priorityFilter.valueChanges.subscribe(() => this.applyFilters());
   this.typeFilter.valueChanges.subscribe(() => this.applyFilters());
 }

 loadSuggestions(): void {
   this.isLoading = true;

   this.maintenanceApi.getSuggestions({ daysAhead: 90 }).subscribe({
     next: (suggestions) => {
       this.allSuggestions = suggestions;
       this.updateStatistics();
       this.applyFilters();
       this.isLoading = false;
     },
     error: (error) => {
       console.error('Error loading suggestions:', error);
       this.snackBar.open('Error al cargar las sugerencias', 'Cerrar', { duration: 3000 });
       this.isLoading = false;
     }
   });
 }

 private updateStatistics(): void {
   this.criticalCount = this.allSuggestions.filter(s => s.priority === 'critical').length;
   this.highPriorityCount = this.allSuggestions.filter(s => s.priority === 'high').length;
   this.mediumPriorityCount = this.allSuggestions.filter(s => s.priority === 'medium').length;
   this.lowPriorityCount = this.allSuggestions.filter(s => s.priority === 'low').length;
   this.totalSuggestions = this.allSuggestions.length;
 }

 private applyFilters(): void {
   let filtered = [...this.allSuggestions];

   // Filtro de búsqueda
   const searchTerm = this.searchControl.value?.toLowerCase();
   if (searchTerm) {
     filtered = filtered.filter(suggestion =>
       suggestion.assetName.toLowerCase().includes(searchTerm) ||
       suggestion.assetLocation.toLowerCase().includes(searchTerm) ||
       suggestion.description.toLowerCase().includes(searchTerm)
     );
   }

   // Filtro de prioridad
   const priorities = this.priorityFilter.value;
   if (priorities && priorities.length > 0) {
     filtered = filtered.filter(suggestion => priorities.includes(suggestion.priority));
   }

   // Filtro de tipo
   const type = this.typeFilter.value;
   if (type) {
     filtered = filtered.filter(suggestion => suggestion.suggestionType === type);
   }

   this.filteredSuggestions = filtered;
   this.groupSuggestionsByPriority();
 }

 private groupSuggestionsByPriority(): void {
   const priorities = ['critical', 'high', 'medium', 'low'];
   this.groupedSuggestions = priorities
     .map(priority => ({
       priority,
       suggestions: this.filteredSuggestions.filter(s => s.priority === priority)
     }))
     .filter(group => group.suggestions.length > 0);
 }

 clearFilters(): void {
   this.searchControl.setValue('');
   this.priorityFilter.setValue([]);
   this.typeFilter.setValue('');
 }

 refreshSuggestions(): void {
   this.loadSuggestions();
   this.snackBar.open('Sugerencias actualizadas', 'Cerrar', { duration: 2000 });
 }

 onPageChange(event: PageEvent): void {
   this.pageSize = event.pageSize;
   // Implementar paginación si es necesario
 }

 scheduleMaintenance(suggestion: MaintenanceSuggestion): void {
   // Implementar modal de programación o navegar al formulario
   this.router.navigate(['/maintenance/new'], {
     queryParams: {
       assetId: suggestion.assetId,
       type: suggestion.suggestionType === 'scheduled' ? 'preventive' : 'predictive',
       priority: suggestion.priority,
       date: suggestion.suggestedDate,
       duration: suggestion.estimatedDuration,
       description: suggestion.description
     }
   });
 }

 scheduleAll(): void {
   if (this.filteredSuggestions.length === 0) {
     this.snackBar.open('No hay sugerencias para programar', 'Cerrar', { duration: 3000 });
     return;
   }

   const confirmMessage = `¿Estás seguro de programar todas las ${this.filteredSuggestions.length} sugerencias?`;
   if (confirm(confirmMessage)) {
     // Implementar programación masiva
     this.snackBar.open('Función de programación masiva próximamente', 'Cerrar', { duration: 3000 });
   }
 }

 dismissSuggestion(suggestion: MaintenanceSuggestion): void {
   if (confirm('¿Estás seguro de descartar esta sugerencia?')) {
     // Implementar descarte de sugerencia
     this.allSuggestions = this.allSuggestions.filter(s =>
       s.assetId !== suggestion.assetId || s.suggestionType !== suggestion.suggestionType
     );
     this.updateStatistics();
     this.applyFilters();
     this.snackBar.open('Sugerencia descartada', 'Cerrar', { duration: 2000 });
   }
 }

 viewAssetDetails(assetId: string): void {
   this.router.navigate(['/assets', assetId]);
 }

 formatDate(dateString: string): string {
   return new Date(dateString).toLocaleDateString('es-GT');
 }

 getPriorityIcon(priority: string): string {
   const icons: { [key: string]: string } = {
     'critical': 'priority_high',
     'high': 'warning',
     'medium': 'info',
     'low': 'low_priority'
   };
   return icons[priority] || 'info';
 }

 getPriorityLabel(priority: string): string {
   const labels: { [key: string]: string } = {
     'critical': 'Crítica',
     'high': 'Alta Prioridad',
     'medium': 'Media Prioridad',
     'low': 'Baja Prioridad'
   };
   return labels[priority] || priority;
 }

 getTypeIcon(type: string): string {
   const icons: { [key: string]: string } = {
     'scheduled': 'schedule',
     'usage_based': 'trending_up',
     'condition_based': 'health_and_safety',
     'failure_prediction': 'warning'
   };
   return icons[type] || 'build';
 }

 getTypeLabel(type: string): string {
   const labels: { [key: string]: string } = {
     'scheduled': 'Programado',
     'usage_based': 'Basado en Uso',
     'condition_based': 'Basado en Condición',
     'failure_prediction': 'Predicción de Fallas'
   };
   return labels[type] || type;
 }
}
