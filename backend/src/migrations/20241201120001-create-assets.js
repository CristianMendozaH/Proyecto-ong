// PATH: backend/migrations/20241201120001-create-assets.js
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
 async up(queryInterface, Sequelize) {
   await queryInterface.createTable('assets', {
     id: {
       type: Sequelize.UUID,
       defaultValue: Sequelize.UUIDV4,
       primaryKey: true,
       allowNull: false
     },
     code: {
       type: Sequelize.STRING,
       allowNull: false,
       unique: true
     },
     type: {
       type: Sequelize.STRING,
       allowNull: false
     },
     brand: {
       type: Sequelize.STRING,
       allowNull: false
     },
     model: {
       type: Sequelize.STRING,
       allowNull: false
     },
     serialNumber: {
       type: Sequelize.STRING,
       allowNull: true,
       unique: true
     },
     status: {
       type: Sequelize.ENUM('available', 'loaned', 'maintenance', 'retired'),
       allowNull: false,
       defaultValue: 'available'
     },
     qrUrl: {
       type: Sequelize.TEXT,
       allowNull: true
     },
     registeredBy: {
       type: Sequelize.UUID,
       allowNull: false,
       references: {
         model: 'users',
         key: 'id'
       },
       onUpdate: 'CASCADE',
       onDelete: 'RESTRICT'
     },
     createdAt: {
       allowNull: false,
       type: Sequelize.DATE,
       defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
     },
     updatedAt: {
       allowNull: false,
       type: Sequelize.DATE,
       defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
     }
   });

   // Crear índices
   await queryInterface.addIndex('assets', ['code'], {
     unique: true,
     name: 'assets_code_unique'
   });

   await queryInterface.addIndex('assets', ['serialNumber'], {
     unique: true,
     name: 'assets_serial_number_unique',
     where: {
       serialNumber: {
         [Sequelize.Op.ne]: null
       }
     }
   });

   await queryInterface.addIndex('assets', ['status'], {
     name: 'assets_status_index'
   });

   await queryInterface.addIndex('assets', ['type'], {
     name: 'assets_type_index'
   });

   await queryInterface.addIndex('assets', ['registeredBy'], {
     name: 'assets_registered_by_index'
   });
 },

 async down(queryInterface, Sequelize) {
   await queryInterface.dropTable('assets');
 }
};