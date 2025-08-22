// PATH: frontend/src/app/features/loans/services/loans.api.ts

import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

export interface Loan {
 id: string;
 assetId: string;
 userId: string;
 borrowerName: string;
 borrowerEmail: string;
 borrowerPhone?: string;
 loanDate: string;
 expectedReturnDate: string;
 actualReturnDate?: string;
 status: 'active' | 'returned' | 'overdue';
 notes?: string;
 returnNotes?: string;
 asset: {
   id: string;
   name: string;
   type: string;
   brand: string;
   model: string;
   serialNumber: string;
 };
 createdAt: string;
 updatedAt: string;
}

export interface CreateLoanRequest {
 assetId: string;
 borrowerName: string;
 borrowerEmail: string;
 borrowerPhone?: string;
 expectedReturnDate: string;
 notes?: string;
}

export interface ReturnLoanRequest {
 returnNotes?: string;
 assetCondition?: 'excellent' | 'good' | 'fair' | 'poor';
}

export interface LoanListResponse {
 loans: Loan[];
 total: number;
 page: number;
 limit: number;
}

export interface LoanStats {
 totalActive: number;
 totalOverdue: number;
 totalReturned: number;
 avgLoanDuration: number;
 mostBorrowedAssets: {
   assetId: string;
   assetName: string;
   timesLoaned: number;
 }[];
}

@Injectable({
 providedIn: 'root'
})
export class LoansApiService {

 constructor(private apiService: ApiService) {}

 // Crear nuevo préstamo
 createLoan(loan: CreateLoanRequest): Observable<Loan> {
   return this.apiService.post<Loan>('/loans', loan);
 }

 // Listar préstamos con filtros y paginación
 listLoans(params?: {
   page?: number;
   limit?: number;
   status?: string;
   search?: string;
   assetId?: string;
   borrower?: string;
   overdue?: boolean;
 }): Observable<LoanListResponse> {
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

   return this.apiService.get<LoanListResponse>(`/loans${queryParams}`);
 }

 // Obtener préstamo por ID
 getLoanById(id: string): Observable<Loan> {
   return this.apiService.get<Loan>(`/loans/${id}`);
 }

 // Registrar devolución de préstamo
 returnLoan(id: string, returnData?: ReturnLoanRequest): Observable<Loan> {
   return this.apiService.put<Loan>(`/loans/${id}/return`, returnData || {});
 }

 // Actualizar préstamo (cambiar fechas, notas, etc.)
 updateLoan(id: string, updates: Partial<CreateLoanRequest>): Observable<Loan> {
   return this.apiService.put<Loan>(`/loans/${id}`, updates);
 }

 // Cancelar préstamo (antes de ser entregado)
 cancelLoan(id: string, reason?: string): Observable<{ message: string }> {
   return this.apiService.delete<{ message: string }>(`/loans/${id}`, { reason });
 }

 // Obtener préstamos activos de un usuario específico
 getUserActiveLoans(userId: string): Observable<Loan[]> {
   return this.apiService.get<Loan[]>(`/loans/user/${userId}/active`);
 }

 // Obtener préstamos de un activo específico (historial)
 getAssetLoans(assetId: string): Observable<Loan[]> {
   return this.apiService.get<Loan[]>(`/loans/asset/${assetId}`);
 }

 // Obtener préstamos vencidos
 getOverdueLoans(): Observable<Loan[]> {
   return this.apiService.get<Loan[]>('/loans/overdue');
 }

 // Extender fecha de devolución
 extendLoan(id: string, newReturnDate: string, reason?: string): Observable<Loan> {
   return this.apiService.put<Loan>(`/loans/${id}/extend`, {
     expectedReturnDate: newReturnDate,
     reason
   });
 }

 // Enviar recordatorio de devolución
 sendReturnReminder(id: string): Observable<{ message: string }> {
   return this.apiService.post<{ message: string }>(`/loans/${id}/reminder`, {});
 }

 // Buscar préstamo por código QR del activo
 searchLoanByQR(qrData: string): Observable<Loan | null> {
   return this.apiService.post<Loan | null>('/loans/search-qr', { qrData });
 }

 // Obtener estadísticas de préstamos
 getLoanStats(period?: 'week' | 'month' | 'year'): Observable<LoanStats> {
   const queryParam = period ? `?period=${period}` : '';
   return this.apiService.get<LoanStats>(`/loans/stats${queryParam}`);
 }

 // Exportar reporte de préstamos
 exportLoans(params?: {
   format?: 'csv' | 'excel' | 'pdf';
   startDate?: string;
   endDate?: string;
   status?: string;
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

   return this.apiService.get(`/loans/export${queryParams}`);
 }

 // Verificar disponibilidad de activo para préstamo
 checkAssetAvailability(assetId: string): Observable<{
   available: boolean;
   reason?: string;
   currentLoan?: Loan;
 }> {
   return this.apiService.get(`/loans/check-availability/${assetId}`);
 }

 // Obtener préstamos que vencen pronto (próximos días)
 getUpcomingReturns(days: number = 7): Observable<Loan[]> {
   return this.apiService.get<Loan[]>(`/loans/upcoming-returns?days=${days}`);
 }
}
