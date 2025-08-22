// PATH: backend/src/models/asset.model.js
import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Asset = sequelize.define('Asset', {
 id: {
   type: DataTypes.UUID,
   defaultValue: DataTypes.UUIDV4,
   primaryKey: true
 },
 code: {
   type: DataTypes.STRING,
   allowNull: false,
   unique: true,
   validate: {
     notEmpty: true,
     len: [3, 20]
   }
 },
 type: {
   type: DataTypes.STRING,
   allowNull: false,
   validate: {
     notEmpty: true,
     isIn: [['laptop', 'desktop', 'tablet', 'projector', 'camera', 'printer', 'other']]
   }
 },
 brand: {
   type: DataTypes.STRING,
   allowNull: false,
   validate: {
     notEmpty: true,
     len: [1, 50]
   }
 },
 model: {
   type: DataTypes.STRING,
   allowNull: false,
   validate: {
     notEmpty: true,
     len: [1, 100]
   }
 },
 serialNumber: {
   type: DataTypes.STRING,
   allowNull: true,
   unique: true,
   validate: {
     len: [0, 100]
   }
 },
 status: {
   type: DataTypes.ENUM('available', 'loaned', 'maintenance', 'retired'),
   allowNull: false,
   defaultValue: 'available'
 },
 qrUrl: {
   type: DataTypes.TEXT,
   allowNull: true
 },
 registeredBy: {
   type: DataTypes.UUID,
   allowNull: false,
   references: {
     model: 'users',
     key: 'id'
   }
 }
}, {
 tableName: 'assets',
 timestamps: true,
 indexes: [
   {
     unique: true,
     fields: ['code']
   },
   {
     unique: true,
     fields: ['serialNumber'],
     where: {
       serialNumber: {
         [DataTypes.Op.ne]: null
       }
     }
   },
   {
     fields: ['status']
   },
   {
     fields: ['type']
   }
 ]
});

// Asociaciones
Asset.associate = function(models) {
 // Un activo pertenece a un usuario que lo registró
 Asset.belongsTo(models.User, {
   foreignKey: 'registeredBy',
   as: 'registeredByUser'
 });
 
 // Un activo puede tener muchos préstamos
 Asset.hasMany(models.Loan, {
   foreignKey: 'assetId',
   as: 'loans'
 });
 
 // Un activo puede tener muchos mantenimientos
 Asset.hasMany(models.Maintenance, {
   foreignKey: 'assetId',
   as: 'maintenances'
 });
};

export default Asset;