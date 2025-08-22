// PATH: backend/src/routes/index.js
import { Router } from 'express';
import authRoutes from './auth.routes.js';
import assetsRoutes from './assets.routes.js';
import loansRoutes from './loans.routes.js';
import returnsRoutes from './returns.routes.js';
import maintenanceRoutes from './maintenance.routes.js';
import qrRoutes from './qr.routes.js';

const router = Router();

// Ruta de health check
router.get('/health', (req, res) => {
 res.json({
   status: 'OK',
   timestamp: new Date().toISOString(),
   service: 'Sistema de Préstamos - ONG Amigos de Santa Cruz',
   version: '1.0.0'
 });
});

// Montar rutas
router.use('/auth', authRoutes);
router.use('/assets', assetsRoutes);
router.use('/loans', loansRoutes);
router.use('/returns', returnsRoutes);
router.use('/maintenance', maintenanceRoutes);
router.use('/qr', qrRoutes);

// Ruta de información de la API
router.get('/', (req, res) => {
 res.json({
   message: 'API Sistema de Préstamos y Gestión de Equipos',
   version: '1.0.0',
   organization: 'ONG Amigos de Santa Cruz',
   endpoints: {
     health: '/api/health',
     auth: '/api/auth',
     assets: '/api/assets',
     loans: '/api/loans',
     returns: '/api/returns',
     maintenance: '/api/maintenance',
     qr: '/api/qr'
   },
   documentation: {
     postman: '/api/docs/postman',
     swagger: '/api/docs/swagger'
   }
 });
});

export default router;