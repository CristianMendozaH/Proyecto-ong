// PATH: backend/src/models/maintenance.model.js
import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Maintenance = sequelize.define('Maintenance', {
 id: {
   type: DataTypes.UUID,
   defaultValue: DataTypes.UUIDV4,
   primaryKey: true
 },
 assetId: {
   type: DataTypes.UUID,
   allowNull: false,
   field: 'asset_id',
   references: {
     model: 'assets',
     key: 'id'
   }
 },
 performedBy: {
   type: DataTypes.UUID,
   allowNull: true,
   references: {
     model: 'users',
     key: 'id'
   }
 },
 kind: {
   type: DataTypes.ENUM('preventive', 'corrective', 'predictive'),
   allowNull: false,
   validate: {
     notEmpty: true
   }
 },
 note: {
   type: DataTypes.TEXT,
   allowNull: false,
   validate: {
     notEmpty: true,
     len: [5, 1000]
   }
 },
 scheduledAt: {
   type: DataTypes.DATE,
   allowNull: false,
   validate: {
     isDate: true,
     notEmpty: true
   }
 },
 executedAt: {
   type: DataTypes.DATE,
   allowNull: true,
   validate: {
     isDate: true
   }
 },
 cost: {
   type: DataTypes.DECIMAL(10, 2),
   allowNull: true,
   validate: {
     min: 0
   }
 },
 status: {
   type: DataTypes.ENUM('scheduled', 'in_progress', 'completed', 'cancelled'),
   allowNull: false,
   defaultValue: 'scheduled'
 }
}, {
 tableName: 'maintenances',
 timestamps: true,
 indexes: [
   {
     fields: ['assetId']
   },
   {
     fields: ['performedBy']
   },
   {
     fields: ['kind']
   },
   {
     fields: ['status']
   },
   {
     fields: ['scheduledAt']
   },
   {
     fields: ['executedAt']
   }
 ]
});

// Asociaciones
Maintenance.associate = function(models) {
 // Un mantenimiento pertenece a un activo
 Maintenance.belongsTo(models.Asset, {
   foreignKey: 'assetId',
   as: 'asset'
 });
 
 // Un mantenimiento puede ser realizado por un usuario
 Maintenance.belongsTo(models.User, {
   foreignKey: 'performedBy',
   as: 'technician'
 });
};

// Método de instancia para verificar si está vencido
Maintenance.prototype.isOverdue = function() {
 if (this.status === 'completed' || this.status === 'cancelled') return false;
 return new Date() > new Date(this.scheduledAt);
};

// Método de instancia para calcular días de retraso
Maintenance.prototype.daysOverdue = function() {
 if (!this.isOverdue()) return 0;
 const today = new Date();
 const scheduledDate = new Date(this.scheduledAt);
 const diffTime = today - scheduledDate;
 return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

// Método de instancia para marcar como completado
Maintenance.prototype.markAsCompleted = function() {
 this.status = 'completed';
 this.executedAt = new Date();
 return this.save();
};

export default Maintenance;