// PATH: backend/migrations/20241201120003-create-maintenances.js
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
 async up(queryInterface, Sequelize) {
   await queryInterface.createTable('maintenances', {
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
     performedBy: {
       type: Sequelize.UUID,
       allowNull: true,
       references: {
         model: 'users',
         key: 'id'
       },
       onUpdate: 'CASCADE',
       onDelete: 'SET NULL'
     },
     kind: {
       type: Sequelize.ENUM('preventive', 'corrective', 'predictive'),
       allowNull: false
     },
     note: {
       type: Sequelize.TEXT,
       allowNull: false
     },
     scheduledAt: {
       type: Sequelize.DATE,
       allowNull: false
     },
     executedAt: {
       type: Sequelize.DATE,
       allowNull: true
     },
     cost: {
       type: Sequelize.DECIMAL(10, 2),
       allowNull: true
     },
     status: {
       type: Sequelize.ENUM('scheduled', 'in_progress', 'completed', 'cancelled'),
       allowNull: false,
       defaultValue: 'scheduled'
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
   await queryInterface.addIndex('maintenances', ['asset_id'], {
     name: 'maintenances_asset_id_index'
   });

   await queryInterface.addIndex('maintenances', ['performedBy'], {
     name: 'maintenances_performed_by_index'
   });

   await queryInterface.addIndex('maintenances', ['kind'], {
     name: 'maintenances_kind_index'
   });

   await queryInterface.addIndex('maintenances', ['status'], {
     name: 'maintenances_status_index'
   });

   await queryInterface.addIndex('maintenances', ['scheduledAt'], {
     name: 'maintenances_scheduled_at_index'
   });

   await queryInterface.addIndex('maintenances', ['executedAt'], {
     name: 'maintenances_executed_at_index'
   });
 },

 async down(queryInterface, Sequelize) {
   await queryInterface.dropTable('maintenances');
 }
};