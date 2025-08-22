// PATH: frontend/src/app/core/interceptors/jwt.interceptor.ts

import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';

@Injectable()
export class JwtInterceptor implements HttpInterceptor {

 constructor(private router: Router) {}

 intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
   // Obtener token del localStorage
   const token = localStorage.getItem('authToken');

   // Clonar la request y agregar Authorization header si existe token
   let authReq = req;
   if (token) {
     authReq = req.clone({
       setHeaders: {
         Authorization: `Bearer ${token}`
       }
     });
   }

   // Manejar la respuesta y errores
   return next.handle(authReq).pipe(
     catchError((error: HttpErrorResponse) => {
       // Si es error 401 (Unauthorized), redirigir a login
       if (error.status === 401) {
         localStorage.removeItem('authToken');
         localStorage.removeItem('currentUser');
         this.router.navigate(['/login']);
       }

       return throwError(() => error);
     })
   );
 }
}
