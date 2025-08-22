// PATH: backend/seeders/20241201120000-seed-admin.js
'use strict';

const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
 async up(queryInterface, Sequelize) {
   // Hashear la contraseña
   const passwordHash = await bcrypt.hash('Admin123*', 12);
   
   await queryInterface.bulkInsert('users', [
     {
       id: uuidv4(),
       fullName: 'Admin',
       email: 'admin@ong.test',
       role: 'admin',
       passwordHash: passwordHash,
       createdAt: new Date(),
       updatedAt: new Date()
     }
   ], {});
 },

 async down(queryInterface, Sequelize) {
   await queryInterface.bulkDelete('users', {
     email: 'admin@ong.test'
   }, {});
 }
};