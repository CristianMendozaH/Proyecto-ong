// PATH: backend/src/middlewares/upload.middleware.js
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

// Para obtener __dirname en ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Directorio de uploads
const uploadDir = path.join(__dirname, '../../', process.env.UPLOAD_DIR || 'uploads');

// Crear directorio si no existe
if (!fs.existsSync(uploadDir)) {
 fs.mkdirSync(uploadDir, { recursive: true });
}

// Configuración de almacenamiento
const storage = multer.diskStorage({
 destination: (req, file, cb) => {
   // Crear subdirectorios por tipo de archivo
   let subDir = 'others';
   if (file.mimetype.startsWith('image/')) {
     subDir = 'images';
   } else if (file.mimetype === 'application/pdf') {
     subDir = 'documents';
   }
   
   const fullPath = path.join(uploadDir, subDir);
   if (!fs.existsSync(fullPath)) {
     fs.mkdirSync(fullPath, { recursive: true });
   }
   
   cb(null, fullPath);
 },
 filename: (req, file, cb) => {
   // Generar nombre único con timestamp
   const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
   const extension = path.extname(file.originalname);
   cb(null, file.fieldname + '-' + uniqueSuffix + extension);
 }
});

// Filtro de archivos permitidos
const fileFilter = (req, file, cb) => {
 // Tipos MIME permitidos
 const allowedMimeTypes = [
   'image/jpeg',
   'image/png',
   'image/gif',
   'image/webp',
   'application/pdf'
 ];
 
 if (allowedMimeTypes.includes(file.mimetype)) {
   cb(null, true);
 } else {
   cb(new Error(`Tipo de archivo no permitido: ${file.mimetype}. Solo se permiten imágenes (JPEG, PNG, GIF, WebP) y PDFs.`), false);
 }
};

// Configuración de multer
const upload = multer({
 storage: storage,
 fileFilter: fileFilter,
 limits: {
   fileSize: 5 * 1024 * 1024, // 5MB máximo
   files: 5 // Máximo 5 archivos por request
 }
});

// Middlewares específicos para diferentes casos de uso
export const uploadSingle = (fieldName) => upload.single(fieldName);
export const uploadMultiple = (fieldName, maxCount = 5) => upload.array(fieldName, maxCount);
export const uploadFields = (fields) => upload.fields(fields);

// Middleware para manejar errores de multer
export const handleUploadError = (error, req, res, next) => {
 if (error instanceof multer.MulterError) {
   if (error.code === 'LIMIT_FILE_SIZE') {
     return res.status(400).json({
       error: 'El archivo es demasiado grande. Máximo 5MB permitido.'
     });
   }
   if (error.code === 'LIMIT_FILE_COUNT') {
     return res.status(400).json({
       error: 'Demasiados archivos. Máximo 5 archivos permitidos.'
     });
   }
   if (error.code === 'LIMIT_UNEXPECTED_FILE') {
     return res.status(400).json({
       error: 'Campo de archivo inesperado.'
     });
   }
 }
 
 if (error.message.includes('Tipo de archivo no permitido')) {
   return res.status(400).json({
     error: error.message
   });
 }
 
 next(error);
};

export default upload;