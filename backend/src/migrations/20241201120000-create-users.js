// PATH: backend/migrations/20241201120000-create-users.js
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
 async up(queryInterface, Sequelize) {
   await queryInterface.createTable('users', {
     id: {
       type: Sequelize.UUID,
       defaultValue: Sequelize.UUIDV4,
       primaryKey: true,
       allowNull: false
     },
     fullName: {
       type: Sequelize.STRING,
       allowNull: false
     },
     email: {
       type: Sequelize.STRING,
       allowNull: false,
       unique: true
     },
     role: {
       type: Sequelize.ENUM('admin', 'staff'),
       allowNull: false,
       defaultValue: 'staff'
     },
     passwordHash: {
       type: Sequelize.STRING,
       allowNull: false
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
   await queryInterface.addIndex('users', ['email'], {
     unique: true,
     name: 'users_email_unique'
   });

   await queryInterface.addIndex('users', ['role'], {
     name: 'users_role_index'
   });
 },

 async down(queryInterface, Sequelize) {
   await queryInterface.dropTable('users');
 }
};