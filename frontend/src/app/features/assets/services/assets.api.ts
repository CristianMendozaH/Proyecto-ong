// PATH: frontend/src/app/features/assets/services/assets.api.ts

import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';

export interface Asset {
 id: string;
 name: string;
 type: string;
 serialNumber: string;
 brand: string;
 model: string;
 status: 'available' | 'loaned' | 'maintenance' | 'retired';
 qrCode?: string;
 location: string;
 condition: 'excellent' | 'good' | 'fair' | 'poor';
 purchaseDate: string;
 warrantyExpiry?: string;
 lastMaintenance?: string;
 nextMaintenance?: string;
 notes?: string;
 createdAt: string;
 updatedAt: string;
}

export interface CreateAssetRequest {
 name: string;
 type: string;
 serialNumber: string;
 brand: string;
 model: string;
 location: string;
 condition: string;
 purchaseDate: string;
 warrantyExpiry?: string;
 notes?: string;
}

export interface UpdateAssetRequest extends Partial<CreateAssetRequest> {
 status?: string;
}

export interface QRCodeResponse {
 qrCode: string;
 assetId: string;
}

export interface AssetListResponse {
 assets: Asset[];
 total: number;
 page: number;
 limit: number;
}

@Injectable({
 providedIn: 'root'
})
export class AssetsApiService {

 constructor(private apiService: ApiService) {}

 // Obtener lista de activos con paginación y filtros
 getAssets(params?: {
   page?: number;
   limit?: number;
   search?: string;
   status?: string;
   type?: string;
 }): Observable<AssetListResponse> {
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

   return this.apiService.get<AssetListResponse>(`/assets${queryParams}`);
 }

 // Obtener un activo por ID
 getAssetById(id: string): Observable<Asset> {
   return this.apiService.get<Asset>(`/assets/${id}`);
 }

 // Crear nuevo activo
 createAsset(asset: CreateAssetRequest): Observable<Asset> {
   return this.apiService.post<Asset>('/assets', asset);
 }

 // Actualizar activo existente
 updateAsset(id: string, asset: UpdateAssetRequest): Observable<Asset> {
   return this.apiService.put<Asset>(`/assets/${id}`, asset);
 }

 // Eliminar activo
 deleteAsset(id: string): Observable<{ message: string }> {
   return this.apiService.delete<{ message: string }>(`/assets/${id}`);
 }

 // Generar código QR para un activo
 generateQR(assetId: string): Observable<QRCodeResponse> {
   return this.apiService.post<QRCodeResponse>(`/assets/${assetId}/qr`, {});
 }

 // Obtener código QR existente
 getQRCode(assetId: string): Observable<QRCodeResponse> {
   return this.apiService.get<QRCodeResponse>(`/assets/${assetId}/qr`);
 }

 // Buscar activo por código QR
 searchByQR(qrData: string): Observable<Asset> {
   return this.apiService.post<Asset>('/assets/search-qr', { qrData });
 }

 // Obtener estadísticas de activos
 getAssetStats(): Observable<{
   total: number;
   available: number;
   loaned: number;
   maintenance: number;
   retired: number;
   byType: { type: string; count: number }[];
   byCondition: { condition: string; count: number }[];
 }> {
   return this.apiService.get('/assets/stats');
 }

 // Exportar lista de activos
 exportAssets(format: 'csv' | 'excel' = 'csv'): Observable<Blob> {
   return this.apiService.get(`/assets/export?format=${format}`);
 }

 // Importar activos desde archivo
 importAssets(file: File): Observable<{
   success: number;
   errors: string[];
   imported: Asset[]
 }> {
   const formData = new FormData();
   formData.append('file', file);
   return this.apiService.post('/assets/import', formData);
 }
}
