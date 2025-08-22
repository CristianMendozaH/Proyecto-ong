// PATH: backend/src/routes/auth.routes.js
import { Router } from 'express';
import { login, seedAdmin, getProfile, refreshToken } from '../controllers/auth.controller.js';
import { userAuth } from '../middlewares/auth.middleware.js';

const router = Router();

// POST /api/auth/login - Iniciar sesión
router.post('/login', login);

// POST /api/auth/seed-admin - Crear usuario administrador inicial (solo desarrollo)
router.post('/seed-admin', seedAdmin);

// GET /api/auth/profile - Obtener perfil del usuario autenticado
router.get('/profile', userAuth, getProfile);

// POST /api/auth/refresh - Renovar token de acceso
router.post('/refresh', refreshToken);

// POST /api/auth/logout - Cerrar sesión (opcional, para invalidar tokens)
router.post('/logout', userAuth, (req, res) => {
 res.json({
   message: 'Sesión cerrada exitosamente',
   timestamp: new Date().toISOString()
 });
});

export default router;