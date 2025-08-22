// PATH: backend/migrations/20241201120002-create-loans.js
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
 async up(queryInterface, Sequelize) {
   await queryInterface.createTable('loans', {
     id: {
       type: Sequelize.UUID,
       defaultValue: Sequelize.UUIDV4,
       primaryKey: true,
       allowNull: false
     },
     asset_id: {
       type: Sequelize.UUID,
       allowNull: false,
       references: {
         model: 'assets',
         key: 'id'
       },
       onUpdate: 'CASCADE',
       onDelete: 'RESTRICT'
     },
     userId: {
       type: Sequelize.UUID,
       allowNull: true,
       references: {
         model: 'users',
         key: 'id'
       },
       onUpdate: 'CASCADE',
       onDelete: 'SET NULL'
     },
     userName: {
       type: Sequelize.STRING,
       allowNull: false
     },
     userDocument: {
       type: Sequelize.STRING,
       allowNull: false
     },
     startDate: {
       type: Sequelize.DATE,
       allowNull: false
     },
     dueDate: {
       type: Sequelize.DATE,
       allowNull: false
     },
     returnDate: {
       type: Sequelize.DATE,
       allowNull: true
     },
     conditionOnReturn: {
       type: Sequelize.TEXT,
       allowNull: true
     },
     status: {
       type: Sequelize.ENUM('active', 'late', 'returned'),
       allowNull: false,
       defaultValue: 'active'
     },
     notes: {
       type: Sequelize.TEXT,
       allowNull: true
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
   await queryInterface.addIndex('loans', ['asset_id'], {
     name: 'loans_asset_id_index'
   });

   await queryInterface.addIndex('loans', ['userId'], {
     name: 'loans_user_id_index'
   });

   await queryInterface.addIndex('loans', ['status'], {
     name: 'loans_status_index'
   });

   await queryInterface.addIndex('loans', ['dueDate'], {
     name: 'loans_due_date_index'
   });

   await queryInterface.addIndex('loans', ['startDate'], {
     name: 'loans_start_date_index'
   });

   await queryInterface.addIndex('loans', ['userDocument'], {
     name: 'loans_user_document_index'
   });
 },

 async down(queryInterface, Sequelize) {
   await queryInterface.dropTable('loans');
 }
};