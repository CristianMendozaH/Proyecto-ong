// PATH: backend/src/services/qr.service.js
import QRCode from 'qrcode';

// Generar código QR como stream y enviarlo a la respuesta
export const streamQR = (res, payload, options = {}) => {
 const { width = 300 } = options;
 
 const qrOptions = {
   width: width,
   margin: 1,
   errorCorrectionLevel: 'M',
   type: 'png',
   quality: 0.92,
   color: {
     dark: '#000000',
     light: '#FFFFFF'
   }
 };
 
 try {
   // Configurar headers para la respuesta
   res.setHeader('Content-Type', 'image/png');
   res.setHeader('Cache-Control', 'no-cache');
   
   // Generar QR y enviarlo como stream
   QRCode.toFileStream(res, payload, qrOptions);
   
 } catch (error) {
   console.error('Error generando código QR:', error);
   res.status(500).json({
     error: 'Error generando código QR'
   });
 }
};

// Generar código QR como buffer
export const generateQRBuffer = async (payload, options = {}) => {
 const { width = 300 } = options;
 
 const qrOptions = {
   width: width,
   margin: 1,
   errorCorrectionLevel: 'M',
   type: 'png',
   quality: 0.92,
   color: {
     dark: '#000000',
     light: '#FFFFFF'
   }
 };
 
 try {
   const buffer = await QRCode.toBuffer(payload, qrOptions);
   return buffer;
 } catch (error) {
   console.error('Error generando código QR como buffer:', error);
   throw new Error('Error generando código QR');
 }
};

// Generar código QR como Data URL (base64)
export const generateQRDataURL = async (payload, options = {}) => {
 const { width = 300 } = options;
 
 const qrOptions = {
   width: width,
   margin: 1,
   errorCorrectionLevel: 'M',
   quality: 0.92,
   color: {
     dark: '#000000',
     light: '#FFFFFF'
   }
 };
 
 try {
   const dataURL = await QRCode.toDataURL(payload, qrOptions);
   return dataURL;
 } catch (error) {
   console.error('Error generando código QR como Data URL:', error);
   throw new Error('Error generando código QR');
 }
};

// Generar payload para código QR de activo
export const generateAssetQRPayload = (asset) => {
 const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
 
 // Crear payload con información del activo
 const payload = {
   type: 'asset',
   id: asset.id,
   code: asset.code,
   url: `${baseUrl}/api/assets/${asset.id}`,
   timestamp: new Date().toISOString()
 };
 
 return JSON.stringify(payload);
};

// Generar payload para código QR de préstamo
export const generateLoanQRPayload = (loan) => {
 const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
 
 const payload = {
   type: 'loan',
   id: loan.id,
   assetCode: loan.asset?.code,
   url: `${baseUrl}/api/loans/${loan.id}`,
   timestamp: new Date().toISOString()
 };
 
 return JSON.stringify(payload);
};

export default {
 streamQR,
 generateQRBuffer,
 generateQRDataURL,
 generateAssetQRPayload,
 generateLoanQRPayload
};