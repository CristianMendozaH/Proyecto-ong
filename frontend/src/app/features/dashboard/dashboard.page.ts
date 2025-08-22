// PATH: frontend/src/app/features/dashboard/dashboard.page.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatGridListModule } from '@angular/material/grid-list';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartConfiguration, ChartData, ChartType } from 'chart.js';
import { ApiService } from '../../core/services/api.service';

interface DashboardMetrics {
 totalAssets: number;
 activeLoans: number;
 maintenancePending: number;
 availableAssets: number;
}

interface ChartDataPoint {
 month: string;
 loans: number;
 returns: number;
}

@Component({
 selector: 'app-dashboard',
 standalone: true,
 imports: [
   CommonModule,
   MatCardModule,
   MatIconModule,
   MatButtonModule,
   MatGridListModule,
   BaseChartDirective
 ],
 template: `
   <div class="dashboard-container">
     <h1 class="dashboard-title">Dashboard - Sistema de Gestión de Equipos</h1>

     <!-- Métricas principales -->
     <mat-grid-list cols="4" rowHeight="120px" gutterSize="16px" class="metrics-grid">
       <mat-grid-tile>
         <mat-card class="metric-card">
           <mat-card-content>
             <div class="metric-content">
               <mat-icon class="metric-icon assets-icon">devices</mat-icon>
               <div class="metric-info">
                 <h2 class="metric-number">{{ metrics.totalAssets }}</h2>
                 <p class="metric-label">Total de Equipos</p>
               </div>
             </div>
           </mat-card-content>
         </mat-card>
       </mat-grid-tile>

       <mat-grid-tile>
         <mat-card class="metric-card">
           <mat-card-content>
             <div class="metric-content">
               <mat-icon class="metric-icon loans-icon">assignment</mat-icon>
               <div class="metric-info">
                 <h2 class="metric-number">{{ metrics.activeLoans }}</h2>
                 <p class="metric-label">Préstamos Activos</p>
               </div>
             </div>
           </mat-card-content>
         </mat-card>
       </mat-grid-tile>

       <mat-grid-tile>
         <mat-card class="metric-card">
           <mat-card-content>
             <div class="metric-content">
               <mat-icon class="metric-icon maintenance-icon">build</mat-icon>
               <div class="metric-info">
                 <h2 class="metric-number">{{ metrics.maintenancePending }}</h2>
                 <p class="metric-label">Mantenimiento Pendiente</p>
               </div>
             </div>
           </mat-card-content>
         </mat-card>
       </mat-grid-tile>

       <mat-grid-tile>
         <mat-card class="metric-card">
           <mat-card-content>
             <div class="metric-content">
               <mat-icon class="metric-icon available-icon">check_circle</mat-icon>
               <div class="metric-info">
                 <h2 class="metric-number">{{ metrics.availableAssets }}</h2>
                 <p class="metric-label">Equipos Disponibles</p>
               </div>
             </div>
           </mat-card-content>
         </mat-card>
       </mat-grid-tile>
     </mat-grid-list>

     <!-- Gráfico de préstamos vs devoluciones -->
     <mat-card class="chart-card">
       <mat-card-header>
         <mat-card-title>Préstamos y Devoluciones por Mes</mat-card-title>
         <mat-card-subtitle>Últimos 6 meses</mat-card-subtitle>
       </mat-card-header>
       <mat-card-content>
         <div class="chart-container">
           <canvas
             baseChart
             [data]="chartData"
             [options]="chartOptions"
             [type]="chartType">
           </canvas>
         </div>
       </mat-card-content>
     </mat-card>

     <!-- Acciones rápidas -->
     <mat-card class="actions-card">
       <mat-card-header>
         <mat-card-title>Acciones Rápidas</mat-card-title>
       </mat-card-header>
       <mat-card-content>
         <div class="actions-grid">
           <button mat-raised-button color="primary" routerLink="/assets">
             <mat-icon>add</mat-icon>
             Nuevo Equipo
           </button>
           <button mat-raised-button color="accent" routerLink="/loans">
             <mat-icon>assignment_turned_in</mat-icon>
             Registrar Préstamo
           </button>
           <button mat-raised-button color="warn" routerLink="/maintenance">
             <mat-icon>build</mat-icon>
             Programar Mantenimiento
           </button>
         </div>
       </mat-card-content>
     </mat-card>
   </div>
 `,
 styles: [`
   .dashboard-container {
     padding: 20px;
     max-width: 1200px;
     margin: 0 auto;
   }

   .dashboard-title {
     margin-bottom: 24px;
     color: #1976d2;
     font-weight: 300;
   }

   .metrics-grid {
     margin-bottom: 24px;
   }

   .metric-card {
     width: 100%;
     height: 100%;
   }

   .metric-content {
     display: flex;
     align-items: center;
     gap: 16px;
     height: 100%;
   }

   .metric-icon {
     font-size: 48px;
     width: 48px;
     height: 48px;
   }

   .assets-icon { color: #1976d2; }
   .loans-icon { color: #388e3c; }
   .maintenance-icon { color: #f57c00; }
   .available-icon { color: #7b1fa2; }

   .metric-info {
     flex: 1;
   }

   .metric-number {
     font-size: 32px;
     font-weight: bold;
     margin: 0;
     line-height: 1;
   }

   .metric-label {
     font-size: 14px;
     color: #666;
     margin: 4px 0 0 0;
   }

   .chart-card {
     margin-bottom: 24px;
   }

   .chart-container {
     height: 400px;
     position: relative;
   }

   .actions-card {
     margin-bottom: 24px;
   }

   .actions-grid {
     display: flex;
     gap: 16px;
     flex-wrap: wrap;
   }

   .actions-grid button {
     display: flex;
     align-items: center;
     gap: 8px;
   }

   @media (max-width: 768px) {
     .metrics-grid {
       grid-template-columns: repeat(2, 1fr) !important;
     }

     .dashboard-container {
       padding: 16px;
     }

     .actions-grid {
       flex-direction: column;
     }
   }

   @media (max-width: 480px) {
     .metrics-grid {
       grid-template-columns: 1fr !important;
     }
   }
 `]
})
export class DashboardPage implements OnInit {
 metrics: DashboardMetrics = {
   totalAssets: 0,
   activeLoans: 0,
   maintenancePending: 0,
   availableAssets: 0
 };

 chartType: ChartType = 'line';
 chartData: ChartData<'line'> = {
   labels: [],
   datasets: []
 };

 chartOptions: ChartConfiguration<'line'>['options'] = {
   responsive: true,
   maintainAspectRatio: false,
   plugins: {
     legend: {
       position: 'top',
     }
   },
   scales: {
     y: {
       beginAtZero: true,
       ticks: {
         stepSize: 1
       }
     }
   }
 };

 constructor(private apiService: ApiService) {}

 ngOnInit(): void {
   this.loadDashboardData();
   this.loadChartData();
 }

 private loadDashboardData(): void {
   this.apiService.get<DashboardMetrics>('/dashboard/metrics').subscribe({
     next: (data) => {
       this.metrics = data;
     },
     error: (error) => {
       console.error('Error loading dashboard metrics:', error);
       // Datos de ejemplo en caso de error
       this.metrics = {
         totalAssets: 45,
         activeLoans: 12,
         maintenancePending: 3,
         availableAssets: 30
       };
     }
   });
 }

 private loadChartData(): void {
   this.apiService.get<ChartDataPoint[]>('/dashboard/chart-data').subscribe({
     next: (data) => {
       this.chartData = {
         labels: data.map(item => item.month),
         datasets: [
           {
             label: 'Préstamos',
             data: data.map(item => item.loans),
             borderColor: '#1976d2',
             backgroundColor: 'rgba(25, 118, 210, 0.1)',
             tension: 0.4
           },
           {
             label: 'Devoluciones',
             data: data.map(item => item.returns),
             borderColor: '#388e3c',
             backgroundColor: 'rgba(56, 142, 60, 0.1)',
             tension: 0.4
           }
         ]
       };
     },
     error: (error) => {
       console.error('Error loading chart data:', error);
       // Datos de ejemplo en caso de error
       this.chartData = {
         labels: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio'],
         datasets: [
           {
             label: 'Préstamos',
             data: [8, 12, 15, 10, 14, 18],
             borderColor: '#1976d2',
             backgroundColor: 'rgba(25, 118, 210, 0.1)',
             tension: 0.4
           },
           {
             label: 'Devoluciones',
             data: [6, 10, 13, 9, 12, 16],
             borderColor: '#388e3c',
             backgroundColor: 'rgba(56, 142, 60, 0.1)',
             tension: 0.4
           }
         ]
       };
     }
   });
 }
}
