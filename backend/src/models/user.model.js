// PATH: backend/src/models/user.model.js
import { DataTypes } from 'sequelize';
import bcrypt from 'bcrypt';
import sequelize from '../config/db.js';

const User = sequelize.define('User', {
 id: {
   type: DataTypes.UUID,
   defaultValue: DataTypes.UUIDV4,
   primaryKey: true
 },
 fullName: {
   type: DataTypes.STRING,
   allowNull: false,
   validate: {
     notEmpty: true,
     len: [2, 100]
   }
 },
 email: {
   type: DataTypes.STRING,
   allowNull: false,
   unique: true,
   validate: {
     isEmail: true,
     notEmpty: true
   }
 },
 role: {
   type: DataTypes.ENUM('admin', 'staff'),
   allowNull: false,
   defaultValue: 'staff'
 },
 passwordHash: {
   type: DataTypes.STRING,
   allowNull: false,
   validate: {
     notEmpty: true
   }
 }
}, {
 tableName: 'users',
 timestamps: true,
 hooks: {
   // Hashear password antes de crear usuario
   beforeCreate: async (user) => {
     if (user.passwordHash) {
       const saltRounds = 12;
       user.passwordHash = await bcrypt.hash(user.passwordHash, saltRounds);
     }
   },
   // Hashear password antes de actualizar si cambió
   beforeUpdate: async (user) => {
     if (user.changed('passwordHash')) {
       const saltRounds = 12;
       user.passwordHash = await bcrypt.hash(user.passwordHash, saltRounds);
     }
   }
 }
});

// Método de instancia para verificar password
User.prototype.checkPassword = async function(plainPassword) {
 return await bcrypt.compare(plainPassword, this.passwordHash);
};

// Método para ocultar password en JSON
User.prototype.toJSON = function() {
 const values = { ...this.get() };
 delete values.passwordHash;
 return values;
};

// Asociaciones
User.associate = function(models) {
 // Un usuario puede tener muchos préstamos
 User.hasMany(models.Loan, {
   foreignKey: 'userId',
   as: 'loans'
 });
 
 // Un usuario puede registrar muchos activos
 User.hasMany(models.Asset, {
   foreignKey: 'registeredBy',
   as: 'registeredAssets'
 });
 
 // Un usuario puede realizar muchos mantenimientos
 User.hasMany(models.Maintenance, {
   foreignKey: 'performedBy',
   as: 'maintenances'
 });
};

export default User;