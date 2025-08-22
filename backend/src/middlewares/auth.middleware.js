// PATH: backend/src/middlewares/auth.middleware.js
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

const auth = (requiredRole = null) => {
 return async (req, res, next) => {
   try {
     // Obtener el token del header Authorization
     const authHeader = req.headers.authorization;
     
     if (!authHeader || !authHeader.startsWith('Bearer ')) {
       return res.status(401).json({
         error: 'Token de acceso requerido'
       });
     }
     
     const token = authHeader.substring(7); // Remover 'Bearer '
     
     if (!token) {
       return res.status(401).json({
         error: 'Token no proporcionado'
       });
     }
     
     // Verificar el token
     const decoded = jwt.verify(token, process.env.JWT_SECRET);
     
     // Buscar el usuario en la base de datos
     const user = await User.findByPk(decoded.userId);
     
     if (!user) {
       return res.status(401).json({
         error: 'Usuario no encontrado'
       });
     }
     
     // Agregar el usuario a la request
     req.user = user;
     
     // Verificar el rol requerido si se especificó
     if (requiredRole && user.role !== requiredRole) {
       return res.status(403).json({
         error: 'Permisos insuficientes para esta operación'
       });
     }
     
     next();
     
   } catch (error) {
     if (error.name === 'JsonWebTokenError') {
       return res.status(401).json({
         error: 'Token inválido'
       });
     }
     
     if (error.name === 'TokenExpiredError') {
       return res.status(401).json({
         error: 'Token expirado'
       });
     }
     
     console.error('Error en middleware de autenticación:', error);
     return res.status(500).json({
       error: 'Error interno del servidor'
     });
   }
 };
};

// Middleware específico para administradores
export const adminAuth = auth('admin');

// Middleware para cualquier usuario autenticado
export const userAuth = auth();

export default auth;