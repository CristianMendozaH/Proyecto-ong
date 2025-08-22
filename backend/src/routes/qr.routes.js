// PATH: backend/src/routes/qr.routes.js
import { Router } from 'express';
import { 
 generateAssetQR, 
 generateLoanQR, 
 generateGenericQR,
 downloadQRSheet
} from '../controllers/qr.controller.js';
import { userAuth } from '../middlewares/auth.middleware.js';

const router = Router();

// GET /api/qr/asset/:code.png - Generar QR para activo por código
router.get('/asset/:code.png', generateAssetQR);

// GET /api/qr/loan/:id.png - Generar QR para préstamo por ID
router.get('/loan/:id.png', userAuth, generateLoanQR);

// POST /api/qr/generate - Generar QR genérico con payload personalizado
router.post('/generate', userAuth, generateGenericQR);

// GET /api/qr/sheet/:assetIds - Generar hoja de QRs para múltiples activos
router.get('/sheet/:assetIds', userAuth, downloadQRSheet);

export default router;