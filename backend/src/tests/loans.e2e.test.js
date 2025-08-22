// PATH: backend/src/tests/loans.e2e.test.js
import request from 'supertest';
import app from '../app.js';
import { User, Asset, Loan } from '../models/index.js';

describe('Loans Endpoints', () => {
 let authToken;
 let testUser;
 let testAsset;
 let testLoan;

 beforeAll(async () => {
   // Crear usuario de prueba para autenticación
   testUser = await User.create({
     fullName: 'Loans Test User',
     email: 'loans-test@example.com',
     role: 'admin',
     passwordHash: 'TestPassword123!'
   });

   // Crear activo de prueba
   testAsset = await Asset.create({
     code: 'LOAN-TEST-001',
     type: 'laptop',
     brand: 'Dell',
     model: 'Test Laptop',
     serialNumber: 'LT123456789',
     status: 'available',
     registeredBy: testUser.id
   });

   // Obtener token de autenticación
   const loginResponse = await request(app)
     .post('/api/auth/login')
     .send({
       email: 'loans-test@example.com',
       password: 'TestPassword123!'
     });
   
   authToken = loginResponse.body.token;
 });

 afterAll(async () => {
   // Limpiar datos de prueba
   if (testLoan) {
     await Loan.destroy({ where: { id: testLoan.id } });
   }
   if (testAsset) {
     await Asset.destroy({ where: { id: testAsset.id } });
   }
   if (testUser) {
     await User.destroy({ where: { id: testUser.id } });
   }
 });

 afterEach(async () => {
   // Limpiar préstamos creados en las pruebas
   await Loan.destroy({ 
     where: { 
       userName: { 
         [Loan.sequelize.Op.like]: 'Test User%' 
       } 
     } 
   });

   // Restaurar activos a estado disponible
   await Asset.update(
     { status: 'available' },
     { where: { code: { [Asset.sequelize.Op.like]: 'LOAN-TEST-%' } } }
   );
 });

 describe('POST /api/loans', () => {
   it('should create loan successfully with valid data', async () => {
     const loanData = {
       assetId: testAsset.id,
       userName: 'Test User Student',
       userDocument: 'DOC123456789',
       userEmail: 'student@example.com',
       startDate: new Date().toISOString(),
       dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 días
       notes: 'Préstamo para proyecto académico'
     };

     const response = await request(app)
       .post('/api/loans')
       .set('Authorization', `Bearer ${authToken}`)
       .send(loanData);

     expect(response.status).toBe(201);
     expect(response.body).toHaveProperty('message', 'Préstamo creado exitosamente');
     expect(response.body).toHaveProperty('loan');
     expect(response.body.loan).toHaveProperty('id');
     expect(response.body.loan).toHaveProperty('assetId', testAsset.id);
     expect(response.body.loan).toHaveProperty('userName', 'Test User Student');
     expect(response.body.loan).toHaveProperty('userDocument', 'DOC123456789');
     expect(response.body.loan).toHaveProperty('status', 'active');
     expect(response.body.loan).toHaveProperty('asset');
     expect(response.body.loan.asset).toHaveProperty('status', 'loaned');

     testLoan = response.body.loan;

     // Verificar que el activo cambió a estado 'loaned'
     const updatedAsset = await Asset.findByPk(testAsset.id);
     expect(updatedAsset.status).toBe('loaned');
   });

   it('should fail to create loan without authentication', async () => {
     const loanData = {
       assetId: testAsset.id,
       userName: 'Test User Student',
       userDocument: 'DOC123456789',
       startDate: new Date().toISOString(),
       dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
     };

     const response = await request(app)
       .post('/api/loans')
       .send(loanData);

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token de acceso requerido');
   });

   it('should fail to create loan with missing required fields', async () => {
     const loanData = {
       assetId: testAsset.id,
       userName: 'Test User Student'
       // Missing userDocument, startDate, dueDate
     };

     const response = await request(app)
       .post('/api/loans')
       .set('Authorization', `Bearer ${authToken}`)
       .send(loanData);

     expect(response.status).toBe(400);
     expect(response.body).toHaveProperty('error', 'AssetId, nombre de usuario, documento, fecha de inicio y fecha de vencimiento son requeridos');
   });

   it('should fail to create loan with invalid dates', async () => {
     const loanData = {
       assetId: testAsset.id,
       userName: 'Test User Student',
       userDocument: 'DOC123456789',
       startDate: new Date().toISOString(),
       dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() // Fecha pasada
     };

     const response = await request(app)
       .post('/api/loans')
       .set('Authorization', `Bearer ${authToken}`)
       .send(loanData);

     expect(response.status).toBe(400);
     expect(response.body.error).toContain('La fecha de vencimiento debe ser');
   });

   it('should fail to create loan for non-existent asset', async () => {
     const fakeAssetId = '00000000-0000-0000-0000-000000000000';
     const loanData = {
       assetId: fakeAssetId,
       userName: 'Test User Student',
       userDocument: 'DOC123456789',
       startDate: new Date().toISOString(),
       dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
     };

     const response = await request(app)
       .post('/api/loans')
       .set('Authorization', `Bearer ${authToken}`)
       .send(loanData);

     expect(response.status).toBe(404);
     expect(response.body).toHaveProperty('error', 'Activo no encontrado');
   });

   it('should fail to create loan for unavailable asset', async () => {
     // Cambiar estado del activo a no disponible
     await testAsset.update({ status: 'maintenance' });

     const loanData = {
       assetId: testAsset.id,
       userName: 'Test User Student',
       userDocument: 'DOC123456789',
       startDate: new Date().toISOString(),
       dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
     };

     const response = await request(app)
       .post('/api/loans')
       .set('Authorization', `Bearer ${authToken}`)
       .send(loanData);

     expect(response.status).toBe(400);
     expect(response.body.error).toContain('El activo no está disponible para préstamo');

     // Restaurar estado del activo
     await testAsset.update({ status: 'available' });
   });

   it('should fail to create loan for asset with active loan', async () => {
     // Crear primer préstamo
     const firstLoanData = {
       assetId: testAsset.id,
       userName: 'First User',
       userDocument: 'DOC111111111',
       startDate: new Date().toISOString(),
       dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
     };

     await request(app)
       .post('/api/loans')
       .set('Authorization', `Bearer ${authToken}`)
       .send(firstLoanData);

     // Intentar crear segundo préstamo para el mismo activo
     const secondLoanData = {
       assetId: testAsset.id,
       userName: 'Second User',
       userDocument: 'DOC222222222',
       startDate: new Date().toISOString(),
       dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
     };

     const response = await request(app)
       .post('/api/loans')
       .set('Authorization', `Bearer ${authToken}`)
       .send(secondLoanData);

     expect(response.status).toBe(409);
     expect(response.body).toHaveProperty('error', 'El activo ya tiene un préstamo activo');
   });

   it('should create loan and link to existing user by email', async () => {
     const loanData = {
       assetId: testAsset.id,
       userName: 'Test User Student',
       userDocument: 'DOC123456789',
       userEmail: 'loans-test@example.com', // Email del usuario existente
       startDate: new Date().toISOString(),
       dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
     };

     const response = await request(app)
       .post('/api/loans')
       .set('Authorization', `Bearer ${authToken}`)
       .send(loanData);

     expect(response.status).toBe(201);
     expect(response.body.loan).toHaveProperty('userId', testUser.id);
     expect(response.body.loan).toHaveProperty('user');
     expect(response.body.loan.user).toHaveProperty('fullName', testUser.fullName);
   });
 });

 describe('GET /api/loans', () => {
   beforeEach(async () => {
     // Crear algunos préstamos de prueba
     const now = new Date();
     const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

     await Loan.bulkCreate([
       {
         assetId: testAsset.id,
         userName: 'Test User One',
         userDocument: 'DOC001',
         startDate: now,
         dueDate: future,
         status: 'active'
       },
       {
         assetId: testAsset.id,
         userName: 'Test User Two',
         userDocument: 'DOC002',
         startDate: now,
         dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000), // Vencido
         status: 'late'
       }
     ]);
   });

   it('should get all loans with authentication', async () => {
     const response = await request(app)
       .get('/api/loans')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('loans');
     expect(response.body).toHaveProperty('pagination');
     expect(Array.isArray(response.body.loans)).toBe(true);
     expect(response.body.loans.length).toBeGreaterThanOrEqual(2);
     expect(response.body.pagination).toHaveProperty('total');
     expect(response.body.pagination).toHaveProperty('page');
     expect(response.body.pagination).toHaveProperty('limit');
   });

   it('should fail to get loans without authentication', async () => {
     const response = await request(app)
       .get('/api/loans');

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token de acceso requerido');
   });

   it('should filter loans by status', async () => {
     const response = await request(app)
       .get('/api/loans?status=active')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body.loans.every(loan => loan.status === 'active')).toBe(true);
   });

   it('should search loans by user name', async () => {
     const response = await request(app)
       .get('/api/loans?search=Test User One')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body.loans.some(loan => loan.userName.includes('Test User One'))).toBe(true);
   });

   it('should include asset and user information', async () => {
     const response = await request(app)
       .get('/api/loans')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     const loan = response.body.loans[0];
     expect(loan).toHaveProperty('asset');
     expect(loan.asset).toHaveProperty('code');
     expect(loan.asset).toHaveProperty('type');
   });
 });

 describe('GET /api/loans/overdue', () => {
   beforeEach(async () => {
     // Crear préstamo vencido
     await Loan.create({
       assetId: testAsset.id,
       userName: 'Test Overdue User',
       userDocument: 'DOCOVERDUE',
       startDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
       dueDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // Vencido hace 3 días
       status: 'active'
     });
   });

   it('should get overdue loans', async () => {
     const response = await request(app)
       .get('/api/loans/overdue')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('overdueLoans');
     expect(response.body).toHaveProperty('count');
     expect(Array.isArray(response.body.overdueLoans)).toBe(true);
     expect(response.body.count).toBeGreaterThanOrEqual(1);
   });

   it('should update status to late for overdue loans', async () => {
     await request(app)
       .get('/api/loans/overdue')
       .set('Authorization', `Bearer ${authToken}`);

     // Verificar que el préstamo vencido cambió a status 'late'
     const overdueLoans = await Loan.findAll({
       where: {
         userName: 'Test Overdue User',
         status: 'late'
       }
     });
     expect(overdueLoans.length).toBeGreaterThan(0);
   });
 });

 describe('GET /api/loans/stats', () => {
   beforeEach(async () => {
     await Loan.bulkCreate([
       {
         assetId: testAsset.id,
         userName: 'Stats User 1',
         userDocument: 'STATS001',
         startDate: new Date(),
         dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
         status: 'active'
       },
       {
         assetId: testAsset.id,
         userName: 'Stats User 2',
         userDocument: 'STATS002',
         startDate: new Date(),
         dueDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
         status: 'late'
       }
     ]);
   });

   it('should get loan statistics', async () => {
     const response = await request(app)
       .get('/api/loans/stats')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('total');
     expect(response.body).toHaveProperty('active');
     expect(response.body).toHaveProperty('overdue');
     expect(response.body).toHaveProperty('byStatus');
     expect(Array.isArray(response.body.byStatus)).toBe(true);
     expect(typeof response.body.total).toBe('number');
     expect(typeof response.body.active).toBe('number');
     expect(typeof response.body.overdue).toBe('number');
   });
 });

 describe('Return Loan Process', () => {
   let activeLoan;

   beforeEach(async () => {
     // Crear préstamo activo para devolver
     const loanData = {
       assetId: testAsset.id,
       userName: 'Test Return User',
       userDocument: 'DOCRETURN',
       startDate: new Date(),
       dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
       status: 'active'
     };

     activeLoan = await Loan.create(loanData);
     await testAsset.update({ status: 'loaned' });
   });

   describe('POST /api/returns/loan/:loanId', () => {
     it('should process return successfully', async () => {
       const returnData = {
         conditionOnReturn: 'Equipo en buenas condiciones',
         notes: 'Devolución sin problemas'
       };

       const response = await request(app)
         .post(`/api/returns/loan/${activeLoan.id}`)
         .set('Authorization', `Bearer ${authToken}`)
         .send(returnData);

       expect(response.status).toBe(200);
       expect(response.body).toHaveProperty('message', 'Devolución procesada exitosamente');
       expect(response.body).toHaveProperty('loan');
       expect(response.body.loan).toHaveProperty('status', 'returned');
       expect(response.body.loan).toHaveProperty('returnDate');
       expect(response.body.loan).toHaveProperty('conditionOnReturn', 'Equipo en buenas condiciones');
       expect(response.body).toHaveProperty('returnInfo');
       expect(response.body.returnInfo).toHaveProperty('assetStatus', 'available');

       // Verificar que el activo volvió a estar disponible
       const updatedAsset = await Asset.findByPk(testAsset.id);
       expect(updatedAsset.status).toBe('available');
     });

     it('should fail to return non-existent loan', async () => {
       const fakeId = '00000000-0000-0000-0000-000000000000';
       const returnData = {
         conditionOnReturn: 'Test condition'
       };

       const response = await request(app)
         .post(`/api/returns/loan/${fakeId}`)
         .set('Authorization', `Bearer ${authToken}`)
         .send(returnData);

       expect(response.status).toBe(404);
       expect(response.body).toHaveProperty('error', 'Préstamo no encontrado');
     });

     it('should fail to return already returned loan', async () => {
       // Marcar préstamo como devuelto
       await activeLoan.update({ 
         status: 'returned',
         returnDate: new Date(),
         conditionOnReturn: 'Already returned'
       });

       const returnData = {
         conditionOnReturn: 'Trying to return again'
       };

       const response = await request(app)
         .post(`/api/returns/loan/${activeLoan.id}`)
         .set('Authorization', `Bearer ${authToken}`)
         .send(returnData);

       expect(response.status).toBe(400);
       expect(response.body).toHaveProperty('error', 'Este préstamo ya fue devuelto');
     });

     it('should set asset to maintenance if damaged', async () => {
       const returnData = {
         conditionOnReturn: 'Equipo dañado, requiere reparación',
         notes: 'Pantalla rota'
       };

       const response = await request(app)
         .post(`/api/returns/loan/${activeLoan.id}`)
         .set('Authorization', `Bearer ${authToken}`)
         .send(returnData);

       expect(response.status).toBe(200);
       expect(response.body.returnInfo.assetStatus).toBe('maintenance');

       // Verificar que el activo está en mantenimiento
       const updatedAsset = await Asset.findByPk(testAsset.id);
       expect(updatedAsset.status).toBe('maintenance');
     });

     it('should fail without condition on return', async () => {
       const returnData = {
         notes: 'Some notes but no condition'
       };

       const response = await request(app)
         .post(`/api/returns/loan/${activeLoan.id}`)
         .set('Authorization', `Bearer ${authToken}`)
         .send(returnData);

       expect(response.status).toBe(400);
       expect(response.body).toHaveProperty('error', 'La condición de devolución es requerida');
     });

     it('should calculate overdue days correctly', async () => {
       // Crear préstamo vencido
       const overdueLoan = await Loan.create({
         assetId: testAsset.id,
         userName: 'Test Overdue Return',
         userDocument: 'DOCOVERDUERETURN',
         startDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
         dueDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // Vencido hace 3 días
         status: 'late'
       });

       const returnData = {
         conditionOnReturn: 'Equipo en buenas condiciones'
       };

       const response = await request(app)
         .post(`/api/returns/loan/${overdueLoan.id}`)
         .set('Authorization', `Bearer ${authToken}`)
         .send(returnData);

       expect(response.status).toBe(200);
       expect(response.body.returnInfo).toHaveProperty('wasOverdue', true);
       expect(response.body.returnInfo).toHaveProperty('daysOverdue');
       expect(response.body.returnInfo.daysOverdue).toBeGreaterThan(0);
     });
   });

   describe('GET /api/returns/pending', () => {
     it('should get pending returns', async () => {
       const response = await request(app)
         .get('/api/returns/pending')
         .set('Authorization', `Bearer ${authToken}`);

       expect(response.status).toBe(200);
       expect(response.body).toHaveProperty('pendingReturns');
       expect(response.body).toHaveProperty('count');
       expect(Array.isArray(response.body.pendingReturns)).toBe(true);
     });

     it('should get only overdue returns when specified', async () => {
       const response = await request(app)
         .get('/api/returns/pending?overdue=true')
         .set('Authorization', `Bearer ${authToken}`);

       expect(response.status).toBe(200);
       expect(response.body.pendingReturns.every(loan => 
         new Date(loan.dueDate) < new Date()
       )).toBe(true);
     });
   });

   describe('GET /api/returns/stats', () => {
     it('should get return statistics', async () => {
       const response = await request(app)
         .get('/api/returns/stats')
         .set('Authorization', `Bearer ${authToken}`);

       expect(response.status).toBe(200);
       expect(response.body).toHaveProperty('period');
       expect(response.body).toHaveProperty('current');
       expect(response.body.period).toHaveProperty('totalReturns');
       expect(response.body.period).toHaveProperty('onTime');
       expect(response.body.period).toHaveProperty('late');
       expect(response.body.current).toHaveProperty('pending');
       expect(response.body.current).toHaveProperty('overdue');
     });
   });
 });
});