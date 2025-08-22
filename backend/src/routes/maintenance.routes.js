// PATH: backend/src/routes/maintenance.routes.js
import { Router } from 'express';
import { 
 getAllMaintenances, 
 getMaintenanceById, 
 createMaintenance, 
 updateMaintenance,
 executeMaintenance,
 getPredictiveSuggestions,
 getMaintenanceStats,
 getMaintenancesByAsset,
 cancelMaintenance
} from '../controllers/maintenance.controller.js';
import { userAuth, adminAuth } from '../middlewares/auth.middleware.js';
import { uploadSingle, handleUploadError } from '../middlewares/upload.middleware.js';

const router = Router();

// GET /api/maintenance - Obtener todos los mantenimientos (con filtros y paginación)
router.get('/', userAuth, getAllMaintenances);

// GET /api/maintenance/suggestions - Obtener sugerencias predictivas
router.get('/suggestions', userAuth, getPredictiveSuggestions);

// GET /api/maintenance/stats - Estadísticas de mantenimientos
router.get('/stats', userAuth, getMaintenanceStats);

// GET /api/maintenance/asset/:assetId - Obtener mantenimientos de un activo específico
router.get('/asset/:assetId', userAuth, getMaintenancesByAsset);

// GET /api/maintenance/:id - Obtener mantenimiento por ID
router.get('/:id', userAuth, getMaintenanceById);

// POST /api/maintenance - Crear nuevo mantenimiento
router.post('/', userAuth, createMaintenance);

// PUT /api/maintenance/:id - Actualizar mantenimiento
router.put('/:id', userAuth, updateMaintenance);

// POST /api/maintenance/:id/execute - Marcar mantenimiento como ejecutado
router.post('/:id/execute', userAuth, uploadSingle('photo'), handleUploadError, executeMaintenance);

// POST /api/maintenance/:id/cancel - Cancelar mantenimiento
router.post('/:id/cancel', userAuth, cancelMaintenance);

export default router;