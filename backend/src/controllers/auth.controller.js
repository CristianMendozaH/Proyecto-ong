// PATH: backend/src/controllers/auth.controller.js
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { User } from '../models/index.js';

// Login de usuario
export const login = async (req, res, next) => {
 try {
   const { email, password } = req.body;
   
   // Validar datos requeridos
   if (!email || !password) {
     return res.status(400).json({
       error: 'Email y contraseña son requeridos'
     });
   }
   
   // Buscar usuario por email
   const user = await User.findOne({
     where: { email: email.toLowerCase() }
   });
   
   if (!user) {
     return res.status(401).json({
       error: 'Credenciales inválidas'
     });
   }
   
   // Verificar contraseña
   const isValidPassword = await user.checkPassword(password);
   
   if (!isValidPassword) {
     return res.status(401).json({
       error: 'Credenciales inválidas'
     });
   }
   
   // Generar JWT token (8 horas de duración)
   const token = jwt.sign(
     {
       userId: user.id,
       email: user.email,
       role: user.role
     },
     process.env.JWT_SECRET,
     { expiresIn: '8h' }
   );
   
   // Respuesta exitosa (sin incluir password)
   res.json({
     message: 'Login exitoso',
     token,
     user: {
       id: user.id,
       fullName: user.fullName,
       email: user.email,
       role: user.role
     },
     expiresIn: '8h'
   });
   
 } catch (error) {
   next(error);
 }
};

// Crear usuario administrador inicial
export const seedAdmin = async (req, res, next) => {
 try {
   // Solo permitir en desarrollo
   if (process.env.NODE_ENV === 'production') {
     return res.status(403).json({
       error: 'Esta función no está disponible en producción'
     });
   }
   
   // Verificar si ya existe un administrador
   const existingAdmin = await User.findOne({
     where: { email: 'admin@ong.test' }
   });
   
   if (existingAdmin) {
     return res.status(409).json({
       error: 'El usuario administrador ya existe',
       email: 'admin@ong.test'
     });
   }
   
   // Crear usuario administrador
   const adminUser = await User.create({
     fullName: 'Admin',
     email: 'admin@ong.test',
     role: 'admin',
     passwordHash: 'Admin123*' // Se hasheará automáticamente en el hook beforeCreate
   });
   
   res.status(201).json({
     message: 'Usuario administrador creado exitosamente',
     user: {
       id: adminUser.id,
       fullName: adminUser.fullName,
       email: adminUser.email,
       role: adminUser.role
     },
     credentials: {
       email: 'admin@ong.test',
       password: 'Admin123*'
     }
   });
   
 } catch (error) {
   next(error);
 }
};

// Obtener perfil del usuario autenticado
export const getProfile = async (req, res, next) => {
 try {
   // El usuario ya está disponible en req.user por el middleware auth
   const user = await User.findByPk(req.user.id, {
     attributes: { exclude: ['passwordHash'] }
   });
   
   if (!user) {
     return res.status(404).json({
       error: 'Usuario no encontrado'
     });
   }
   
   res.json({
     user: user
   });
   
 } catch (error) {
   next(error);
 }
};

// Renovar token de acceso
export const refreshToken = async (req, res, next) => {
 try {
   const { token } = req.body;
   
   if (!token) {
     return res.status(400).json({
       error: 'Token requerido'
     });
   }
   
   // Verificar token actual (permitir tokens expirados para renovación)
   let decoded;
   try {
     decoded = jwt.verify(token, process.env.JWT_SECRET);
   } catch (error) {
     if (error.name === 'TokenExpiredError') {
       // Permitir renovación de tokens expirados recientes (últimas 24h)
       decoded = jwt.decode(token);
       const expiredTime = new Date(decoded.exp * 1000);
       const now = new Date();
       const hoursSinceExpired = (now - expiredTime) / (1000 * 60 * 60);
       
       if (hoursSinceExpired > 24) {
         return res.status(401).json({
           error: 'Token expirado hace demasiado tiempo'
         });
       }
     } else {
       return res.status(401).json({
         error: 'Token inválido'
       });
     }
   }
   
   // Buscar usuario
   const user = await User.findByPk(decoded.userId);
   
   if (!user) {
     return res.status(401).json({
       error: 'Usuario no encontrado'
     });
   }
   
   // Generar nuevo token
   const newToken = jwt.sign(
     {
       userId: user.id,
       email: user.email,
       role: user.role
     },
     process.env.JWT_SECRET,
     { expiresIn: '8h' }
   );
   
   res.json({
     message: 'Token renovado exitosamente',
     token: newToken,
     expiresIn: '8h'
   });
   
 } catch (error) {
   next(error);
 }
};

export default {
 login,
 seedAdmin,
 getProfile,
 refreshToken
};