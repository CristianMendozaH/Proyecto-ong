// PATH: backend/src/routes/returns.routes.js
import { Router } from 'express';
import { 
  processReturn, 
  getReturnHistory, 
  getReturnById,
  getPendingReturns,
  getReturnStats,
  bulkProcessReturns
} from '../controllers/returns.controller.js';
import { userAuth } from '../middlewares/auth.middleware.js';
import { uploadSingle, handleUploadError } from '../middlewares/upload.middleware.js';

const router = Router();

// GET /api/returns - Obtener historial de devoluciones
router.get('/', userAuth, getReturnHistory);

// GET /api/returns/pending - Obtener devoluciones pendientes
router.get('/pending', userAuth, getPendingReturns);

// GET /api/returns/stats - Estadísticas de devoluciones
router.get('/stats', userAuth, getReturnStats);

// GET /api/returns/:id - Obtener devolución por ID
router.get('/:id', userAuth, getReturnById);

// POST /api/returns/loan/:loanId - Procesar devolución de un préstamo
router.post('/loan/:loanId', userAuth, uploadSingle('photo'), handleUploadError, processReturn);

// POST /api/returns/bulk - Procesar múltiples devoluciones
router.post('/bulk', userAuth, bulkProcessReturns);

export default router;