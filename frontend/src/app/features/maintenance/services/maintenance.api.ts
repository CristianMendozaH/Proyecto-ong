// PATH: frontend/src/app/features/maintenance/services/maintenance.api.ts

import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

export interface MaintenanceRecord {
 id: string;
 assetId: string;
 type: 'preventive' | 'corrective' | 'predictive';
 status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
 priority: 'low' | 'medium' | 'high' | 'critical';
 title: string;
 description: string;
 scheduledDate: string;
 completedDate?: string;
 estimatedDuration: number; // en horas
 actualDuration?: number; // en horas
 cost?: number;
 technician?: string;
 technicianEmail?: string;
 notes?: string;
 completionNotes?: string;
 partsUsed?: MaintenancePart[];
 asset: {
   id: string;
   name: string;
   type: string;
   brand: string;
   model: string;
   serialNumber: string;
   location: string;
 };
 createdBy: string;
 createdAt: string;
 updatedAt: string;
}

export interface MaintenancePart {
 name: string;
 quantity: number;
 cost?: number;
 supplier?: string;
}

export interface CreateMaintenanceRequest {
 assetId: string;
 type: 'preventive' | 'corrective' | 'predictive';
 priority: 'low' | 'medium' | 'high' | 'critical';
 title: string;
 description: string;
 scheduledDate: string;
 estimatedDuration: number;
 technician?: string;
 technicianEmail?: string;
 notes?: string;
}

export interface UpdateMaintenanceRequest extends Partial<CreateMaintenanceRequest> {
 status?: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
 completedDate?: string;
 actualDuration?: number;
 cost?: number;
 completionNotes?: string;
 partsUsed?: MaintenancePart[];
}

export interface MaintenanceListResponse {
 maintenance: MaintenanceRecord[];
 total: number;
 page: number;
 limit: number;
}

export interface MaintenanceSuggestion {
 assetId: string;
 assetName: string;
 assetType: string;
 assetLocation: string;
 suggestionType: 'scheduled' | 'usage_based' | 'condition_based' | 'failure_prediction';
 priority: 'low' | 'medium' | 'high' | 'critical';
 reason: string;
 description: string;
 suggestedDate: string;
 estimatedDuration: number;
 lastMaintenance?: string;
 usageMetrics?: {
   daysInUse: number;
   totalLoans: number;
   averageUsagePerMonth: number;
 };
 riskFactors?: string[];
 recommendations?: string[];
}

export interface MaintenanceStats {
 totalScheduled: number;
 totalInProgress: number;
 totalCompleted: number;
 totalOverdue: number;
 avgCompletionTime: number;
 costThisMonth: number;
 costThisYear: number;
 upcomingMaintenance: number;
 criticalIssues: number;
 maintenanceByType: {
   preventive: number;
   corrective: number;
   predictive: number;
 };
 topAssetsByMaintenance: {
   assetId: string;
   assetName: string;
   maintenanceCount: number;
   totalCost: number;
 }[];
}

export interface MaintenanceCalendarEvent {
 id: string;
 title: string;
 start: string;
 end: string;
 type: 'preventive' | 'corrective' | 'predictive';
 priority: 'low' | 'medium' | 'high' | 'critical';
 status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
 assetName: string;
 technician?: string;
}

@Injectable({
 providedIn: 'root'
})
export class MaintenanceApiService {

 constructor(private apiService: ApiService) {}

 // Listar registros de mantenimiento con filtros
 getMaintenanceRecords(params?: {
   page?: number;
   limit?: number;
   status?: string;
   type?: string;
   priority?: string;
   assetId?: string;
   technician?: string;
   startDate?: string;
   endDate?: string;
   search?: string;
 }): Observable<MaintenanceListResponse> {
   let queryParams = '';
   if (params) {
     const searchParams = new URLSearchParams();
     Object.entries(params).forEach(([key, value]) => {
       if (value !== undefined && value !== null) {
         searchParams.append(key, value.toString());
       }
     });
     queryParams = searchParams.toString() ? `?${searchParams.toString()}` : '';
   }

   return this.apiService.get<MaintenanceListResponse>(`/maintenance${queryParams}`);
 }

 // Obtener registro de mantenimiento por ID
 getMaintenanceById(id: string): Observable<MaintenanceRecord> {
   return this.apiService.get<MaintenanceRecord>(`/maintenance/${id}`);
 }

 // Crear nuevo registro de mantenimiento
 createMaintenance(maintenance: CreateMaintenanceRequest): Observable<MaintenanceRecord> {
   return this.apiService.post<MaintenanceRecord>('/maintenance', maintenance);
 }

 // Actualizar registro de mantenimiento
 updateMaintenance(id: string, maintenance: UpdateMaintenanceRequest): Observable<MaintenanceRecord> {
   return this.apiService.put<MaintenanceRecord>(`/maintenance/${id}`, maintenance);
 }

 // Eliminar registro de mantenimiento
 deleteMaintenance(id: string): Observable<{ message: string }> {
   return this.apiService.delete<{ message: string }>(`/maintenance/${id}`);
 }

 // Iniciar mantenimiento (cambiar estado a in_progress)
 startMaintenance(id: string): Observable<MaintenanceRecord> {
   return this.apiService.put<MaintenanceRecord>(`/maintenance/${id}/start`, {});
 }

 // Completar mantenimiento
 completeMaintenance(id: string, completionData: {
   actualDuration?: number;
   cost?: number;
   completionNotes?: string;
   partsUsed?: MaintenancePart[];
 }): Observable<MaintenanceRecord> {
   return this.apiService.put<MaintenanceRecord>(`/maintenance/${id}/complete`, completionData);
 }

 // Cancelar mantenimiento
 cancelMaintenance(id: string, reason?: string): Observable<MaintenanceRecord> {
   return this.apiService.put<MaintenanceRecord>(`/maintenance/${id}/cancel`, { reason });
 }

 // Obtener sugerencias de mantenimiento predictivo
 getSuggestions(params?: {
   assetId?: string;
   type?: string;
   priority?: string;
   daysAhead?: number;
 }): Observable<MaintenanceSuggestion[]> {
   let queryParams = '';
   if (params) {
     const searchParams = new URLSearchParams();
     Object.entries(params).forEach(([key, value]) => {
       if (value !== undefined && value !== null) {
         searchParams.append(key, value.toString());
       }
     });
     queryParams = searchParams.toString() ? `?${searchParams.toString()}` : '';
   }

   return this.apiService.get<MaintenanceSuggestion[]>(`/maintenance/suggestions${queryParams}`);
 }

 // Crear mantenimiento desde sugerencia
 createFromSuggestion(suggestion: MaintenanceSuggestion, additionalData?: {
   technician?: string;
   technicianEmail?: string;
   notes?: string;
 }): Observable<MaintenanceRecord> {
   const maintenanceData: CreateMaintenanceRequest = {
     assetId: suggestion.assetId,
     type: suggestion.suggestionType === 'scheduled' ? 'preventive' : 'predictive',
     priority: suggestion.priority,
     title: `Mantenimiento sugerido: ${suggestion.assetName}`,
     description: suggestion.description,
     scheduledDate: suggestion.suggestedDate,
     estimatedDuration: suggestion.estimatedDuration,
     ...additionalData
   };

   return this.apiService.post<MaintenanceRecord>('/maintenance/from-suggestion', maintenanceData);
 }

 // Obtener historial de mantenimiento de un activo
 getAssetMaintenanceHistory(assetId: string): Observable<MaintenanceRecord[]> {
   return this.apiService.get<MaintenanceRecord[]>(`/maintenance/asset/${assetId}/history`);
 }

 // Obtener próximos mantenimientos
 getUpcomingMaintenance(days: number = 30): Observable<MaintenanceRecord[]> {
   return this.apiService.get<MaintenanceRecord[]>(`/maintenance/upcoming?days=${days}`);
 }

 // Obtener mantenimientos vencidos
 getOverdueMaintenance(): Observable<MaintenanceRecord[]> {
   return this.apiService.get<MaintenanceRecord[]>('/maintenance/overdue');
 }

 // Obtener estadísticas de mantenimiento
 getMaintenanceStats(period?: 'week' | 'month' | 'quarter' | 'year'): Observable<MaintenanceStats> {
   const queryParam = period ? `?period=${period}` : '';
   return this.apiService.get<MaintenanceStats>(`/maintenance/stats${queryParam}`);
 }

 // Obtener eventos para calendario de mantenimiento
 getCalendarEvents(startDate: string, endDate: string): Observable<MaintenanceCalendarEvent[]> {
   return this.apiService.get<MaintenanceCalendarEvent[]>(
     `/maintenance/calendar?start=${startDate}&end=${endDate}`
   );
 }

 // Programar mantenimiento recurrente
 scheduleRecurringMaintenance(data: {
   assetId: string;
   type: 'preventive';
   title: string;
   description: string;
   estimatedDuration: number;
   recurrencePattern: 'weekly' | 'monthly' | 'quarterly' | 'yearly';
   recurrenceInterval: number; // cada X semanas/meses/etc
   startDate: string;
   endDate?: string;
   technician?: string;
   technicianEmail?: string;
 }): Observable<{ message: string; scheduledCount: number }> {
   return this.apiService.post('/maintenance/recurring', data);
 }

 // Exportar reporte de mantenimiento
 exportMaintenanceReport(params?: {
   format?: 'csv' | 'excel' | 'pdf';
   startDate?: string;
   endDate?: string;
   status?: string;
   type?: string;
   assetId?: string;
 }): Observable<Blob> {
   let queryParams = '';
   if (params) {
     const searchParams = new URLSearchParams();
     Object.entries(params).forEach(([key, value]) => {
       if (value !== undefined && value !== null) {
         searchParams.append(key, value.toString());
       }
     });
     queryParams = searchParams.toString() ? `?${searchParams.toString()}` : '';
   }

   return this.apiService.get(`/maintenance/export${queryParams}`);
 }

 // Enviar notificación de mantenimiento
 sendMaintenanceNotification(id: string, type: 'reminder' | 'assignment' | 'completion'): Observable<{ message: string }> {
   return this.apiService.post<{ message: string }>(`/maintenance/${id}/notify`, { type });
 }

 // Obtener métricas de rendimiento de activos
 getAssetPerformanceMetrics(assetId: string): Observable<{
   totalMaintenanceHours: number;
   averageDowntime: number;
   maintenanceCost: number;
   reliabilityScore: number;
   nextSuggestedMaintenance: string;
   maintenanceFrequency: number;
 }> {
   return this.apiService.get(`/maintenance/asset/${assetId}/metrics`);
 }
}
