// PATH: backend/src/models/loan.model.js
import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Loan = sequelize.define('Loan', {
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
 userId: {
   type: DataTypes.UUID,
   allowNull: true,
   references: {
     model: 'users',
     key: 'id'
   }
 },
 userName: {
   type: DataTypes.STRING,
   allowNull: false,
   validate: {
     notEmpty: true,
     len: [2, 100]
   }
 },
 userDocument: {
   type: DataTypes.STRING,
   allowNull: false,
   validate: {
     notEmpty: true,
     len: [5, 20]
   }
 },
 startDate: {
   type: DataTypes.DATE,
   allowNull: false,
   validate: {
     isDate: true,
     notEmpty: true
   }
 },
 dueDate: {
   type: DataTypes.DATE,
   allowNull: false,
   validate: {
     isDate: true,
     notEmpty: true,
     isAfterStartDate(value) {
       if (value <= this.startDate) {
         throw new Error('La fecha de vencimiento debe ser posterior a la fecha de inicio');
       }
     }
   }
 },
 returnDate: {
   type: DataTypes.DATE,
   allowNull: true,
   validate: {
     isDate: true
   }
 },
 conditionOnReturn: {
   type: DataTypes.TEXT,
   allowNull: true
 },
 status: {
   type: DataTypes.ENUM('active', 'late', 'returned'),
   allowNull: false,
   defaultValue: 'active'
 },
 notes: {
   type: DataTypes.TEXT,
   allowNull: true
 }
}, {
 tableName: 'loans',
 timestamps: true,
 indexes: [
   {
     fields: ['assetId']
   },
   {
     fields: ['userId']
   },
   {
     fields: ['status']
   },
   {
     fields: ['dueDate']
   },
   {
     fields: ['startDate']
   }
 ]
});

// Asociaciones
Loan.associate = function(models) {
 // Un préstamo pertenece a un activo
 Loan.belongsTo(models.Asset, {
   foreignKey: 'assetId',
   as: 'asset'
 });
 
 // Un préstamo puede pertenecer a un usuario registrado (opcional)
 Loan.belongsTo(models.User, {
   foreignKey: 'userId',
   as: 'user'
 });
};

// Método de instancia para verificar si está vencido
Loan.prototype.isOverdue = function() {
 if (this.status === 'returned') return false;
 return new Date() > new Date(this.dueDate);
};

// Método de instancia para calcular días de retraso
Loan.prototype.daysOverdue = function() {
 if (!this.isOverdue()) return 0;
 const today = new Date();
 const dueDate = new Date(this.dueDate);
 const diffTime = today - dueDate;
 return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

export default Loan;