// PATH: backend/src/models/index.js
import sequelize from '../config/db.js';
import User from './user.model.js';
import Asset from './asset.model.js';
import Loan from './loan.model.js';
import Maintenance from './maintenance.model.js';

// Objeto que contendrá todos los modelos
const models = {
 User,
 Asset,
 Loan,
 Maintenance,
 sequelize
};

// Establecer asociaciones si existen
Object.keys(models).forEach(modelName => {
 if (models[modelName].associate) {
   models[modelName].associate(models);
 }
});

export {
 sequelize,
 User,
 Asset,
 Loan,
 Maintenance
};

export default models;