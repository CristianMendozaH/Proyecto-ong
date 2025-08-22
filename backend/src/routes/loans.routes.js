// PATH: backend/src/routes/loans.routes.js
import { Router } from 'express';
import { 
 getAllLoans, 
 getLoanById, 
 createLoan, 
 updateLoan, 
 getLoansByAsset,
 getLoansByUser,
 getOverdueLoans,
 getLoanStats
} from '../controllers/loans.controller.js';
import { userAuth } from '../middlewares/auth.middleware.js';

const router = Router();

// GET /api/loans - Obtener todos los préstamos (con filtros y paginación)
router.get('/', userAuth, getAllLoans);

// GET /api/loans/overdue - Obtener préstamos vencidos
router.get('/overdue', userAuth, getOverdueLoans);

// GET /api/loans/stats - Estadísticas de préstamos
router.get('/stats', userAuth, getLoanStats);

// GET /api/loans/asset/:assetId - Obtener préstamos de un activo específico
router.get('/asset/:assetId', userAuth, getLoansByAsset);

// GET /api/loans/user/:userId - Obtener préstamos de un usuario específico
router.get('/user/:userId', userAuth, getLoansByUser);

// GET /api/loans/:id - Obtener préstamo por ID
router.get('/:id', userAuth, getLoanById);

// POST /api/loans - Crear nuevo préstamo
router.post('/', userAuth, createLoan);

// PUT /api/loans/:id - Actualizar préstamo
router.put('/:id', userAuth, updateLoan);

export default router;