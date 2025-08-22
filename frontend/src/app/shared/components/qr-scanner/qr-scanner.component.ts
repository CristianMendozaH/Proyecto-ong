// PATH: frontend/src/app/shared/components/qr-scanner/qr-scanner.component.ts

import { Component, OnInit, OnDestroy, Output, EventEmitter, Input, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { ZXingScannerComponent } from '@zxing/ngx-scanner';
import { BarcodeFormat, Result } from '@zxing/library';

export interface QRScanResult {
 text: string;
 format: string;
 timestamp: Date;
}

@Component({
 selector: 'app-qr-scanner',
 standalone: true,
 imports: [
   CommonModule,
   MatButtonModule,
   MatIconModule,
   MatSnackBarModule,
   MatProgressSpinnerModule,
   MatSelectModule,
   MatFormFieldModule,
   ZXingScannerComponent
 ],
 template: `
   <div class="qr-scanner-container">
     <!-- Controles superiores -->
     <div class="scanner-controls">
       <div class="controls-left">
         <button mat-icon-button (click)="toggleScanner()" [disabled]="!hasPermission">
           <mat-icon>{{ isScanning ? 'stop' : 'play_arrow' }}</mat-icon>
         </button>

         <button mat-icon-button (click)="switchCamera()"
           [disabled]="!hasPermission || availableCameras.length <= 1">
           <mat-icon>flip_camera_android</mat-icon>
         </button>

         <button mat-icon-button (click)="toggleTorch()"
           [disabled]="!hasPermission || !hasTorch">
           <mat-icon>{{ torchEnabled ? 'flashlight_off' : 'flashlight_on' }}</mat-icon>
         </button>
       </div>

       <div class="controls-right">
         <mat-form-field appearance="outline" class="camera-select">
           <mat-label>Cámara</mat-label>
           <mat-select [(value)]="selectedCamera" (selectionChange)="onCameraChange($event)">
             <mat-option *ngFor="let camera of availableCameras" [value]="camera.deviceId">
               {{ camera.label || 'Cámara ' + (availableCameras.indexOf(camera) + 1) }}
             </mat-option>
           </mat-select>
         </mat-form-field>
       </div>
     </div>

     <!-- Estado de permisos -->
     <div *ngIf="!hasPermission && !isLoading" class="permission-message">
       <mat-icon>camera_alt</mat-icon>
       <h3>Acceso a la cámara requerido</h3>
       <p>Para escanear códigos QR, necesitamos acceso a tu cámara.</p>
       <button mat-raised-button color="primary" (click)="requestPermission()">
         <mat-icon>camera_alt</mat-icon>
         Permitir acceso a la cámara
       </button>
     </div>

     <!-- Scanner -->
     <div class="scanner-viewport" [class.scanning]="isScanning && hasPermission">
       <div *ngIf="isLoading" class="loading-overlay">
         <mat-spinner></mat-spinner>
         <p>Iniciando cámara...</p>
       </div>

       <zxing-scanner
         #scanner
         *ngIf="hasPermission && !showManualInput"
         [device]="currentDevice"
         [enable]="isScanning"
         [formats]="allowedFormats"
         [torch]="torchEnabled"
         (scanSuccess)="onScanSuccess($event)"
         (scanError)="onScanError($event)"
         (camerasFound)="onCamerasFound($event)"
         (camerasNotFound)="onCamerasNotFound()"
         (permissionResponse)="onPermissionResponse($event)"
         (hasDevices)="onHasDevices($event)">
       </zxing-scanner>

       <!-- Overlay de escaneo -->
       <div *ngIf="hasPermission && isScanning" class="scan-overlay">
         <div class="scan-frame">
           <div class="corner top-left"></div>
           <div class="corner top-right"></div>
           <div class="corner bottom-left"></div>
           <div class="corner bottom-right"></div>
         </div>
         <div class="scan-instruction">
           <p>{{ scanInstruction }}</p>
         </div>
       </div>

       <!-- Entrada manual como alternativa -->
       <div *ngIf="showManualInput" class="manual-input">
         <mat-form-field appearance="outline" class="full-width">
           <mat-label>Código QR/Barcode</mat-label>
           <input matInput [(ngModel)]="manualCode"
             placeholder="Ingresa el código manualmente"
             (keyup.enter)="processManualCode()">
           <mat-icon matSuffix>qr_code</mat-icon>
         </mat-form-field>
         <div class="manual-actions">
           <button mat-button (click)="toggleManualInput()">
             <mat-icon>camera_alt</mat-icon>
             Volver a escanear
           </button>
           <button mat-raised-button color="primary"
             (click)="processManualCode()"
             [disabled]="!manualCode">
             <mat-icon>done</mat-icon>
             Procesar
           </button>
         </div>
       </div>
     </div>

     <!-- Controles inferiores -->
     <div class="scanner-footer">
       <button mat-button (click)="toggleManualInput()">
         <mat-icon>keyboard</mat-icon>
         {{ showManualInput ? 'Escanear' : 'Entrada manual' }}
       </button>

       <div class="scan-history" *ngIf="recentScans.length > 0">
         <span class="history-label">Último escaneo:</span>
         <span class="history-code">{{ recentScans[0].text }}</span>
         <button mat-icon-button (click)="clearHistory()" matTooltip="Limpiar historial">
           <mat-icon>clear</mat-icon>
         </button>
       </div>
     </div>

     <!-- Mensaje de error -->
     <div *ngIf="errorMessage" class="error-message">
       <mat-icon>error</mat-icon>
       <span>{{ errorMessage }}</span>
       <button mat-icon-button (click)="clearError()">
         <mat-icon>close</mat-icon>
       </button>
     </div>
   </div>
 `,
 styles: [`
   .qr-scanner-container {
     width: 100%;
     max-width: 500px;
     margin: 0 auto;
     border-radius: 8px;
     overflow: hidden;
     background: #000;
     position: relative;
   }

   .scanner-controls {
     display: flex;
     justify-content: space-between;
     align-items: center;
     padding: 12px 16px;
     background: rgba(0, 0, 0, 0.8);
     color: white;
   }

   .controls-left {
     display: flex;
     gap: 8px;
   }

   .controls-right {
     min-width: 150px;
   }

   .camera-select {
     color: white;
   }

   .camera-select ::ng-deep .mat-mdc-form-field-outline {
     color: rgba(255, 255, 255, 0.5);
   }

   .camera-select ::ng-deep .mat-mdc-form-field-label {
     color: rgba(255, 255, 255, 0.7);
   }

   .permission-message {
     display: flex;
     flex-direction: column;
     align-items: center;
     justify-content: center;
     padding: 40px 20px;
     text-align: center;
     background: #fafafa;
     color: #666;
   }

   .permission-message mat-icon {
     font-size: 64px;
     width: 64px;
     height: 64px;
     margin-bottom: 16px;
     color: #ccc;
   }

   .permission-message h3 {
     margin: 0 0 8px 0;
     color: #333;
   }

   .permission-message p {
     margin: 0 0 24px 0;
     max-width: 300px;
   }

   .scanner-viewport {
     position: relative;
     width: 100%;
     height: 400px;
     background: #000;
     overflow: hidden;
   }

   .scanner-viewport.scanning {
     background: transparent;
   }

   .loading-overlay {
     position: absolute;
     top: 0;
     left: 0;
     right: 0;
     bottom: 0;
     display: flex;
     flex-direction: column;
     align-items: center;
     justify-content: center;
     background: rgba(0, 0, 0, 0.8);
     color: white;
     z-index: 10;
   }

   .loading-overlay p {
     margin-top: 16px;
     color: rgba(255, 255, 255, 0.8);
   }

   zxing-scanner {
     width: 100%;
     height: 100%;
   }

   .scan-overlay {
     position: absolute;
     top: 0;
     left: 0;
     right: 0;
     bottom: 0;
     display: flex;
     flex-direction: column;
     align-items: center;
     justify-content: center;
     pointer-events: none;
     z-index: 5;
   }

   .scan-frame {
     position: relative;
     width: 250px;
     height: 250px;
     border: 2px solid rgba(255, 255, 255, 0.5);
     border-radius: 12px;
   }

   .corner {
     position: absolute;
     width: 24px;
     height: 24px;
     border: 3px solid #00ff00;
   }

   .corner.top-left {
     top: -3px;
     left: -3px;
     border-right: none;
     border-bottom: none;
     border-top-left-radius: 12px;
   }

   .corner.top-right {
     top: -3px;
     right: -3px;
     border-left: none;
     border-bottom: none;
     border-top-right-radius: 12px;
   }

   .corner.bottom-left {
     bottom: -3px;
     left: -3px;
     border-right: none;
     border-top: none;
     border-bottom-left-radius: 12px;
   }

   .corner.bottom-right {
     bottom: -3px;
     right: -3px;
     border-left: none;
     border-top: none;
     border-bottom-right-radius: 12px;
   }

   .scan-instruction {
     margin-top: 24px;
     text-align: center;
   }

   .scan-instruction p {
     color: white;
     background: rgba(0, 0, 0, 0.7);
     padding: 8px 16px;
     border-radius: 20px;
     margin: 0;
     font-size: 14px;
   }

   .manual-input {
     position: absolute;
     top: 50%;
     left: 50%;
     transform: translate(-50%, -50%);
     width: 90%;
     background: white;
     padding: 24px;
     border-radius: 8px;
     box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
   }

   .full-width {
     width: 100%;
   }

   .manual-actions {
     display: flex;
     justify-content: space-between;
     margin-top: 16px;
   }

   .scanner-footer {
     display: flex;
     justify-content: space-between;
     align-items: center;
     padding: 12px 16px;
     background: rgba(0, 0, 0, 0.8);
     color: white;
     min-height: 56px;
   }

   .scan-history {
     display: flex;
     align-items: center;
     gap: 8px;
     font-size: 12px;
   }

   .history-label {
     color: rgba(255, 255, 255, 0.7);
   }

   .history-code {
     color: #00ff00;
     font-family: monospace;
     max-width: 150px;
     overflow: hidden;
     text-overflow: ellipsis;
     white-space: nowrap;
   }

   .error-message {
     display: flex;
     align-items: center;
     gap: 8px;
     padding: 12px 16px;
     background: #f44336;
     color: white;
     position: absolute;
     bottom: 0;
     left: 0;
     right: 0;
     z-index: 15;
   }

   .error-message mat-icon {
     font-size: 20px;
     width: 20px;
     height: 20px;
   }

   @media (max-width: 480px) {
     .scanner-controls {
       flex-direction: column;
       gap: 12px;
     }

     .controls-right {
       width: 100%;
     }

     .scan-frame {
       width: 200px;
       height: 200px;
     }

     .scanner-footer {
       flex-direction: column;
       gap: 8px;
       align-items: stretch;
     }

     .scan-history {
       justify-content: center;
     }
   }
 `]
})
export class QrScannerComponent implements OnInit, OnDestroy {
 @ViewChild('scanner') scanner!: ZXingScannerComponent;

 @Input() scanInstruction = 'Coloca el código QR dentro del marco';
 @Input() allowedFormats: BarcodeFormat[] = [BarcodeFormat.QR_CODE, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39];
 @Input() autoStart = true;

 @Output() scanResult = new EventEmitter<QRScanResult>();
 @Output() scanError = new EventEmitter<string>();

 // Estado del scanner
 isScanning = false;
 hasPermission = false;
 isLoading = false;
 torchEnabled = false;
 hasTorch = false;
 showManualInput = false;

 // Dispositivos de cámara
 availableCameras: MediaDeviceInfo[] = [];
 currentDevice: MediaDeviceInfo | undefined;
 selectedCamera = '';

 // Entrada manual y historial
 manualCode = '';
 recentScans: QRScanResult[] = [];
 errorMessage = '';

 constructor(private snackBar: MatSnackBar) {}

 ngOnInit(): void {
   if (this.autoStart) {
     this.requestPermission();
   }
 }

 ngOnDestroy(): void {
   this.stopScanner();
 }

 async requestPermission(): Promise<void> {
   this.isLoading = true;
   this.errorMessage = '';

   try {
     const stream = await navigator.mediaDevices.getUserMedia({ video: true });
     stream.getTracks().forEach(track => track.stop()); // Cerrar el stream de prueba
     this.hasPermission = true;
     this.isLoading = false;

     if (this.autoStart) {
       this.startScanner();
     }
   } catch (error) {
     this.hasPermission = false;
     this.isLoading = false;
     this.errorMessage = 'No se pudo acceder a la cámara. Verifica los permisos.';
     this.scanError.emit('Camera permission denied');
   }
 }

 startScanner(): void {
   if (!this.hasPermission) {
     this.requestPermission();
     return;
   }

   this.isScanning = true;
   this.showManualInput = false;
   this.errorMessage = '';
 }

 stopScanner(): void {
   this.isScanning = false;
 }

 toggleScanner(): void {
   if (this.isScanning) {
     this.stopScanner();
   } else {
     this.startScanner();
   }
 }

 switchCamera(): void {
   if (this.availableCameras.length <= 1) return;

   const currentIndex = this.availableCameras.findIndex(
     camera => camera.deviceId === this.selectedCamera
   );
   const nextIndex = (currentIndex + 1) % this.availableCameras.length;

   this.selectedCamera = this.availableCameras[nextIndex].deviceId;
   this.currentDevice = this.availableCameras[nextIndex];
 }

 toggleTorch(): void {
   if (!this.hasTorch) return;
   this.torchEnabled = !this.torchEnabled;
 }

 toggleManualInput(): void {
   this.showManualInput = !this.showManualInput;
   if (this.showManualInput) {
     this.stopScanner();
     this.manualCode = '';
   } else {
     this.startScanner();
   }
 }

 processManualCode(): void {
   if (!this.manualCode.trim()) return;

   const result: QRScanResult = {
     text: this.manualCode.trim(),
     format: 'MANUAL_INPUT',
     timestamp: new Date()
   };

   this.onCodeScanned(result);
   this.manualCode = '';
 }

 clearHistory(): void {
   this.recentScans = [];
 }

 clearError(): void {
   this.errorMessage = '';
 }

 // Eventos del scanner
 onScanSuccess(result: string): void {
   const scanResult: QRScanResult = {
     text: result,
     format: 'QR_CODE', // Podríamos detectar el formato real si es necesario
     timestamp: new Date()
   };

   this.onCodeScanned(scanResult);
 }

 onScanError(error: any): void {
   console.warn('Scan error:', error);
   // No mostrar errores menores de escaneo para evitar spam
 }

 onCamerasFound(cameras: MediaDeviceInfo[]): void {
   this.availableCameras = cameras;

   if (cameras.length > 0 && !this.currentDevice) {
     // Preferir cámara trasera si está disponible
     const backCamera = cameras.find(camera =>
       camera.label.toLowerCase().includes('back') ||
       camera.label.toLowerCase().includes('rear')
     );

     this.currentDevice = backCamera || cameras[0];
     this.selectedCamera = this.currentDevice.deviceId;
   }
 }

 onCamerasNotFound(): void {
   this.errorMessage = 'No se encontraron cámaras disponibles';
   this.scanError.emit('No cameras found');
 }

 onPermissionResponse(permission: boolean): void {
   this.hasPermission = permission;

   if (!permission) {
     this.errorMessage = 'Permisos de cámara denegados';
     this.scanError.emit('Camera permission denied');
   }
 }

 onHasDevices(hasDevices: boolean): void {
   if (!hasDevices) {
     this.errorMessage = 'No hay dispositivos de cámara disponibles';
     this.scanError.emit('No camera devices available');
   }
 }

 onCameraChange(event: any): void {
   const deviceId = event.value;
   this.currentDevice = this.availableCameras.find(camera => camera.deviceId === deviceId);
 }

 private onCodeScanned(result: QRScanResult): void {
   // Agregar al historial (mantener solo los últimos 5)
   this.recentScans.unshift(result);
   if (this.recentScans.length > 5) {
     this.recentScans = this.recentScans.slice(0, 5);
   }

   // Emitir resultado
   this.scanResult.emit(result);

   // Mostrar notificación
   this.snackBar.open(`Código escaneado: ${result.text}`, 'Cerrar', {
     duration: 3000,
     panelClass: ['success-snackbar']
   });

   // Opcional: pausar el scanner después del escaneo
   // this.stopScanner();
 }
}
