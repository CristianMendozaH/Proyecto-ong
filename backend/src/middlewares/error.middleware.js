// PATH: backend/src/middlewares/error.middleware.js

const errorHandler = (err, req, res, next) => {
 // Si ya se envió la respuesta, delegamos al error handler por defecto de Express
 if (res.headersSent) {
   return next(err);
 }

 // Determinar el status code
 let statusCode = err.statusCode || err.status || 500;
 
 // Determinar el mensaje de error
 let message = err.message || 'Error interno del servidor';
 
 // Manejo específico de errores de Sequelize
 if (err.name === 'SequelizeValidationError') {
   statusCode = 400;
   message = err.errors.map(e => e.message).join(', ');
 } else if (err.name === 'SequelizeUniqueConstraintError') {
   statusCode = 409;
   message = 'Ya existe un registro con estos datos únicos';
 } else if (err.name === 'SequelizeForeignKeyConstraintError') {
   statusCode = 400;
   message = 'Referencia inválida a otro registro';
 } else if (err.name === 'SequelizeDatabaseError') {
   statusCode = 500;
   message = 'Error en la base de datos';
 }
 
 // Manejo de errores de JWT
 if (err.name === 'JsonWebTokenError') {
   statusCode = 401;
   message = 'Token inválido';
 } else if (err.name === 'TokenExpiredError') {
   statusCode = 401;
   message = 'Token expirado';
 }
 
 // En desarrollo, incluir stack trace
 const response = {
   error: message
 };
 
 if (process.env.NODE_ENV === 'development') {
   response.stack = err.stack;
   response.details = err;
 }
 
 // Log del error
 console.error(`Error ${statusCode}:`, message);
 if (process.env.NODE_ENV === 'development') {
   console.error(err.stack);
 }
 
 res.status(statusCode).json(response);
};

export default errorHandler;