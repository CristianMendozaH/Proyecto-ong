// PATH: backend/src/server.js
import 'dotenv/config';
import app from './app.js';
import sequelize from './config/db.js';

const PORT = process.env.PORT || 4000;

// Validar conexión a la base de datos antes de levantar el servidor
async function startServer() {
 try {
   // Probar conexión a PostgreSQL
   await sequelize.authenticate();
   console.log('✅ Database connection established successfully');
   
   // Sincronizar modelos (solo en desarrollo)
   if (process.env.NODE_ENV === 'development') {
     await sequelize.sync({ alter: false });
     console.log('📊 Database models synchronized');
   }
   
   // Levantar servidor
   app.listen(PORT, () => {
     console.log(`🚀 API on http://localhost:${PORT}`);
   });
   
 } catch (error) {
   console.error('❌ Unable to connect to database:', error.message);
   process.exit(1);
 }
}

startServer();