// PATH: frontend/src/app/core/services/api.service.ts

import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

@Injectable({
 providedIn: 'root'
})
export class ApiService {
 private readonly baseUrl = environment.apiBase;

 constructor(private http: HttpClient) {}

 get<T>(endpoint: string): Observable<T> {
   return this.http.get<T>(`${this.baseUrl}${endpoint}`)
     .pipe(catchError(this.handleError));
 }

 post<T>(endpoint: string, data: any): Observable<T> {
   return this.http.post<T>(`${this.baseUrl}${endpoint}`, data)
     .pipe(catchError(this.handleError));
 }

 put<T>(endpoint: string, data: any): Observable<T> {
   return this.http.put<T>(`${this.baseUrl}${endpoint}`, data)
     .pipe(catchError(this.handleError));
 }

 delete<T>(endpoint: string): Observable<T> {
   return this.http.delete<T>(`${this.baseUrl}${endpoint}`)
     .pipe(catchError(this.handleError));
 }

 private handleError(error: HttpErrorResponse): Observable<never> {
   let errorMessage = 'Error desconocido';

   if (error.error instanceof ErrorEvent) {
     // Error del lado del cliente
     errorMessage = `Error: ${error.error.message}`;
   } else {
     // Error del lado del servidor
     errorMessage = error.error?.message || `Error ${error.status}: ${error.statusText}`;
   }

   console.error('Error en API:', errorMessage);
   return throwError(() => new Error(errorMessage));
 }
}
