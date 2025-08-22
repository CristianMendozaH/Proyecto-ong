// PATH: backend/src/routes/assets.routes.js
import { Router } from 'express';
import { 
 getAllAssets, 
 getAssetById, 
 createAsset, 
 updateAsset, 
 deleteAsset,
 generateAssetQR,
 getAssetStats,
 searchAssets
} from '../controllers/assets.controller.js';
import { userAuth, adminAuth } from '../middlewares/auth.middleware.js';
import { uploadSingle, handleUploadError } from '../middlewares/upload.middleware.js';

const router = Router();

// GET /api/assets - Obtener todos los activos (con filtros y paginación)
router.get('/', userAuth, getAllAssets);

// GET /api/assets/search - Buscar activos por código, tipo, marca, etc.
router.get('/search', userAuth, searchAssets);

// GET /api/assets/stats - Estadísticas de activos
router.get('/stats', userAuth, getAssetStats);

// GET /api/assets/:id - Obtener activo por ID
router.get('/:id', userAuth, getAssetById);

// POST /api/assets - Crear nuevo activo
router.post('/', userAuth, uploadSingle('image'), handleUploadError, createAsset);

// PUT /api/assets/:id - Actualizar activo
router.put('/:id', userAuth, uploadSingle('image'), handleUploadError, updateAsset);

// DELETE /api/assets/:id - Eliminar activo (solo admin)
router.delete('/:id', adminAuth, deleteAsset);

// POST /api/assets/:id/qr - Generar código QR para el activo
router.post('/:id/qr', userAuth, generateAssetQR);

export default router;