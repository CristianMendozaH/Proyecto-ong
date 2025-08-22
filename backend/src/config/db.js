// PATH: backend/src/config/db.js
import { Sequelize } from 'sequelize';

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://localhost:5432/sistema_prestamos_db';
const isProduction = process.env.NODE_ENV === 'production';

// Configuración de Sequelize
const sequelizeConfig = {
 // Desactivar logging en producción
 logging: isProduction ? false : console.log,
 
 // Pool de conexiones
 pool: {
   max: 10,
   min: 0,
   acquire: 30000,
   idle: 10000
 },
 
 // Configuración para producción (SSL)
 dialectOptions: isProduction ? {
   ssl: {
     require: true,
     rejectUnauthorized: false // Para servicios como Heroku Postgres
   }
 } : {},
 
 // Configuración general
 dialect: 'postgres',
 timezone: '-06:00' // Zona horaria de Guatemala (UTC-6)
};

// Crear instancia de Sequelize
const sequelize = new Sequelize(DATABASE_URL, sequelizeConfig);

export default sequelize;