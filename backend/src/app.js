// PATH: backend/src/app.js
import express from 'express';
import { engine } from 'express-handlebars';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';

// Importar middlewares y rutas
import apiRoutes from './routes/index.js';
import errorMiddleware from './middlewares/error.middleware.js';

// Para obtener __dirname en ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middlewares de seguridad y compresión
app.use(helmet({
 contentSecurityPolicy: false // Permitir cargar recursos para QR y admin
}));
app.use(cors({
 origin: process.env.NODE_ENV === 'production' 
   ? ['https://tu-dominio.com'] 
   : ['http://localhost:4200', 'http://localhost:3000'],
 credentials: true
}));
app.use(compression());

// Logging
app.use(morgan('dev'));

// Parseo de body
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Archivos estáticos
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Configurar Handlebars como motor de plantillas
app.engine('.hbs', engine({
 extname: '.hbs',
 defaultLayout: 'main',
 layoutsDir: path.join(__dirname, 'views/layouts/'),
 partialsDir: path.join(__dirname, 'views/partials/'),
 helpers: {
   // Helper para formatear fechas
   formatDate: (date) => {
     if (!date) return '';
     return new Date(date).toLocaleDateString('es-GT');
   },
   // Helper para comparaciones en plantillas
   eq: (a, b) => a === b
 }
}));
app.set('view engine', '.hbs');
app.set('views', path.join(__dirname, 'views'));

// Rutas de administración (renderizado del lado del servidor)
app.get('/admin/login', (req, res) => {
 res.render('admin/login', {
   title: 'Iniciar Sesión - Sistema de Préstamos',
   layout: 'main'
 });
});

app.get('/admin', (req, res) => {
 res.render('admin/dashboard', {
   title: 'Dashboard - Sistema de Préstamos',
   layout: 'main'
 });
});

// Rutas API
app.use('/api', apiRoutes);

// Ruta raíz
app.get('/', (req, res) => {
 res.json({
   message: 'Sistema de Préstamos y Gestión de Equipos - ONG Amigos de Santa Cruz',
   version: '1.0.0',
   endpoints: {
     api: '/api',
     admin: '/admin',
     login: '/admin/login'
   }
 });
});

// Manejo de rutas no encontradas
app.use('*', (req, res) => {
 res.status(404).json({
   error: 'Endpoint no encontrado',
   path: req.originalUrl
 });
});

// Middleware de manejo de errores (debe ir al final)
app.use(errorMiddleware);

export default app;