// PATH: backend/src/tests/maintenance.e2e.test.js
import request from 'supertest';
import app from '../app.js';
import { User, Asset, Maintenance, Loan } from '../models/index.js';

describe('Maintenance Endpoints', () => {
 let authToken;
 let testUser;
 let testAsset;
 let testMaintenance;

 beforeAll(async () => {
   // Crear usuario de prueba para autenticación
   testUser = await User.create({
     fullName: 'Maintenance Test User',
     email: 'maintenance-test@example.com',
     role: 'admin',
     passwordHash: 'TestPassword123!'
   });

   // Crear activo de prueba
   testAsset = await Asset.create({
     code: 'MAINT-TEST-001',
     type: 'laptop',
     brand: 'Dell',
     model: 'Test Maintenance Laptop',
     serialNumber: 'MT123456789',
     status: 'available',
     registeredBy: testUser.id
   });

   // Obtener token de autenticación
   const loginResponse = await request(app)
     .post('/api/auth/login')
     .send({
       email: 'maintenance-test@example.com',
       password: 'TestPassword123!'
     });
   
   authToken = loginResponse.body.token;
 });

 afterAll(async () => {
   // Limpiar datos de prueba
   if (testMaintenance) {
     await Maintenance.destroy({ where: { id: testMaintenance.id } });
   }
   if (testAsset) {
     await Asset.destroy({ where: { id: testAsset.id } });
   }
   if (testUser) {
     await User.destroy({ where: { id: testUser.id } });
   }
 });

 afterEach(async () => {
   // Limpiar mantenimientos creados en las pruebas
   await Maintenance.destroy({ 
     where: { 
       note: { 
         [Maintenance.sequelize.Op.like]: 'Test maintenance%' 
       } 
     } 
   });

   // Limpiar préstamos de prueba
   await Loan.destroy({
     where: {
       userName: {
         [Loan.sequelize.Op.like]: 'Test User%'
       }
     }
   });
 });

 describe('POST /api/maintenance', () => {
   it('should create maintenance successfully with valid data', async () => {
     const maintenanceData = {
       assetId: testAsset.id,
       kind: 'preventive',
       note: 'Test maintenance - routine check',
       scheduledAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 días
       cost: 50.00
     };

     const response = await request(app)
       .post('/api/maintenance')
       .set('Authorization', `Bearer ${authToken}`)
       .send(maintenanceData);

     expect(response.status).toBe(201);
     expect(response.body).toHaveProperty('message', 'Mantenimiento programado exitosamente');
     expect(response.body).toHaveProperty('maintenance');
     expect(response.body.maintenance).toHaveProperty('id');
     expect(response.body.maintenance).toHaveProperty('assetId', testAsset.id);
     expect(response.body.maintenance).toHaveProperty('kind', 'preventive');
     expect(response.body.maintenance).toHaveProperty('note', 'Test maintenance - routine check');
     expect(response.body.maintenance).toHaveProperty('status', 'scheduled');
     expect(response.body.maintenance).toHaveProperty('cost', '50.00');
     expect(response.body.maintenance).toHaveProperty('performedBy', testUser.id);
     expect(response.body.maintenance).toHaveProperty('asset');
     expect(response.body.maintenance).toHaveProperty('technician');

     testMaintenance = response.body.maintenance;
   });

   it('should fail to create maintenance without authentication', async () => {
     const maintenanceData = {
       assetId: testAsset.id,
       kind: 'preventive',
       note: 'Test maintenance',
       scheduledAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
     };

     const response = await request(app)
       .post('/api/maintenance')
       .send(maintenanceData);

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token de acceso requerido');
   });

   it('should fail to create maintenance with missing required fields', async () => {
     const maintenanceData = {
       assetId: testAsset.id,
       kind: 'preventive'
       // Missing note and scheduledAt
     };

     const response = await request(app)
       .post('/api/maintenance')
       .set('Authorization', `Bearer ${authToken}`)
       .send(maintenanceData);

     expect(response.status).toBe(400);
     expect(response.body).toHaveProperty('error', 'AssetId, tipo, nota y fecha programada son requeridos');
   });

   it('should fail to create maintenance with invalid kind', async () => {
     const maintenanceData = {
       assetId: testAsset.id,
       kind: 'invalid-kind',
       note: 'Test maintenance',
       scheduledAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
     };

     const response = await request(app)
       .post('/api/maintenance')
       .set('Authorization', `Bearer ${authToken}`)
       .send(maintenanceData);

     expect(response.status).toBe(400);
     expect(response.body.error).toContain('Tipo de mantenimiento inválido');
   });

   it('should fail to create maintenance for non-existent asset', async () => {
     const fakeAssetId = '00000000-0000-0000-0000-000000000000';
     const maintenanceData = {
       assetId: fakeAssetId,
       kind: 'preventive',
       note: 'Test maintenance',
       scheduledAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
     };

     const response = await request(app)
       .post('/api/maintenance')
       .set('Authorization', `Bearer ${authToken}`)
       .send(maintenanceData);

     expect(response.status).toBe(404);
     expect(response.body).toHaveProperty('error', 'Activo no encontrado');
   });

   it('should fail to create maintenance with past date', async () => {
     const maintenanceData = {
       assetId: testAsset.id,
       kind: 'preventive',
       note: 'Test maintenance',
       scheduledAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString() // Fecha pasada
     };

     const response = await request(app)
       .post('/api/maintenance')
       .set('Authorization', `Bearer ${authToken}`)
       .send(maintenanceData);

     expect(response.status).toBe(400);
     expect(response.body).toHaveProperty('error', 'La fecha programada debe ser futura');
   });
 });

 describe('GET /api/maintenance', () => {
   beforeEach(async () => {
     // Crear algunos mantenimientos de prueba
     await Maintenance.bulkCreate([
       {
         assetId: testAsset.id,
         kind: 'preventive',
         note: 'Test maintenance 1',
         scheduledAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
         status: 'scheduled',
         performedBy: testUser.id
       },
       {
         assetId: testAsset.id,
         kind: 'corrective',
         note: 'Test maintenance 2',
         scheduledAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
         status: 'completed',
         executedAt: new Date(),
         performedBy: testUser.id
       }
     ]);
   });

   it('should get all maintenances with authentication', async () => {
     const response = await request(app)
       .get('/api/maintenance')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('maintenances');
     expect(response.body).toHaveProperty('pagination');
     expect(Array.isArray(response.body.maintenances)).toBe(true);
     expect(response.body.maintenances.length).toBeGreaterThanOrEqual(2);
     expect(response.body.pagination).toHaveProperty('total');
     expect(response.body.pagination).toHaveProperty('page');
     expect(response.body.pagination).toHaveProperty('limit');
   });

   it('should fail to get maintenances without authentication', async () => {
     const response = await request(app)
       .get('/api/maintenance');

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token de acceso requerido');
   });

   it('should filter maintenances by status', async () => {
     const response = await request(app)
       .get('/api/maintenance?status=scheduled')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body.maintenances.every(maintenance => maintenance.status === 'scheduled')).toBe(true);
   });

   it('should filter maintenances by kind', async () => {
     const response = await request(app)
       .get('/api/maintenance?kind=preventive')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body.maintenances.every(maintenance => maintenance.kind === 'preventive')).toBe(true);
   });

   it('should include asset and technician information', async () => {
     const response = await request(app)
       .get('/api/maintenance')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     const maintenance = response.body.maintenances[0];
     expect(maintenance).toHaveProperty('asset');
     expect(maintenance.asset).toHaveProperty('code');
     expect(maintenance.asset).toHaveProperty('type');
     expect(maintenance).toHaveProperty('technician');
   });
 });

 describe('GET /api/maintenance/suggestions', () => {
   beforeEach(async () => {
     // Crear activos con diferentes escenarios para sugerencias predictivas
     const oldAsset = await Asset.create({
       code: 'OLD-ASSET-001',
       type: 'laptop',
       brand: 'HP',
       model: 'Old Laptop',
       status: 'available',
       registeredBy: testUser.id
     });

     const highUsageAsset = await Asset.create({
       code: 'HIGH-USAGE-001',
       type: 'desktop',
       brand: 'Dell',
       model: 'High Usage Desktop',
       status: 'available',
       registeredBy: testUser.id
     });

     // Crear préstamos frecuentes para el activo de alto uso
     const recentDate = new Date(Date.now() - 20 * 24 * 60 * 60 * 1000); // 20 días atrás
     for (let i = 0; i < 6; i++) {
       await Loan.create({
         assetId: highUsageAsset.id,
         userName: `Test User ${i}`,
         userDocument: `DOC00${i}`,
         startDate: new Date(recentDate.getTime() + i * 3 * 24 * 60 * 60 * 1000),
         dueDate: new Date(recentDate.getTime() + (i + 1) * 3 * 24 * 60 * 60 * 1000),
         status: 'returned',
         returnDate: new Date(recentDate.getTime() + (i + 1) * 3 * 24 * 60 * 60 * 1000)
       });
     }

     // Crear mantenimiento antiguo para el activo viejo
     await Maintenance.create({
       assetId: oldAsset.id,
       kind: 'preventive',
       note: 'Old maintenance',
       scheduledAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000), // 120 días atrás
       executedAt: new Date(Date.now() - 120 * 24 * 60 * 60 * 1000),
       status: 'completed',
       performedBy: testUser.id
     });
   });

   it('should get predictive maintenance suggestions successfully', async () => {
     const response = await request(app)
       .get('/api/maintenance/suggestions')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('total');
     expect(response.body).toHaveProperty('suggestions');
     expect(response.body).toHaveProperty('analysisDate');
     expect(response.body).toHaveProperty('criteria');
     expect(Array.isArray(response.body.suggestions)).toBe(true);
     expect(typeof response.body.total).toBe('number');
     expect(response.body.criteria).toHaveProperty('highUsageThreshold');
     expect(response.body.criteria).toHaveProperty('analysisPerdiod');
     expect(response.body.criteria).toHaveProperty('maintenanceGracePeriod');
   });

   it('should fail to get suggestions without authentication', async () => {
     const response = await request(app)
       .get('/api/maintenance/suggestions');

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token de acceso requerido');
   });

   it('should accept custom parameters for suggestions', async () => {
     const response = await request(app)
       .get('/api/maintenance/suggestions?days=60&count=3&grace=60')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body.criteria.analysisPerdiod).toBe(60);
     expect(response.body.criteria.highUsageThreshold).toBe(3);
     expect(response.body.criteria.maintenanceGracePeriod).toBe(60);
   });

   it('should return suggestions with proper structure', async () => {
     const response = await request(app)
       .get('/api/maintenance/suggestions')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     
     if (response.body.suggestions.length > 0) {
       const suggestion = response.body.suggestions[0];
       expect(suggestion).toHaveProperty('asset');
       expect(suggestion).toHaveProperty('reason');
       expect(suggestion).toHaveProperty('priority');
       expect(suggestion).toHaveProperty('details');
       expect(suggestion).toHaveProperty('suggestedType');
       expect(suggestion).toHaveProperty('estimatedDate');
       expect(suggestion.asset).toHaveProperty('id');
       expect(suggestion.asset).toHaveProperty('code');
       expect(suggestion.asset).toHaveProperty('type');
       expect(['high_usage', 'overdue_maintenance', 'high_usage_and_overdue']).toContain(suggestion.reason);
       expect(['low', 'medium', 'high']).toContain(suggestion.priority);
     }
   });

   it('should prioritize suggestions correctly', async () => {
     const response = await request(app)
       .get('/api/maintenance/suggestions')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     
     if (response.body.suggestions.length > 1) {
       const suggestions = response.body.suggestions;
       const priorities = suggestions.map(s => s.priority);
       const priorityOrder = { high: 3, medium: 2, low: 1 };
       
       // Verificar que están ordenadas de mayor a menor prioridad
       for (let i = 0; i < priorities.length - 1; i++) {
         expect(priorityOrder[priorities[i]]).toBeGreaterThanOrEqual(priorityOrder[priorities[i + 1]]);
       }
     }
   });
 });

 describe('POST /api/maintenance/:id/execute', () => {
   let scheduledMaintenance;

   beforeEach(async () => {
     scheduledMaintenance = await Maintenance.create({
       assetId: testAsset.id,
       kind: 'preventive',
       note: 'Test scheduled maintenance',
       scheduledAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // Ayer
       status: 'scheduled',
       performedBy: testUser.id
     });
   });

   it('should execute maintenance successfully', async () => {
     const executeData = {
       note: 'Maintenance completed successfully',
       cost: 75.50,
       assetCondition: 'good'
     };

     const response = await request(app)
       .post(`/api/maintenance/${scheduledMaintenance.id}/execute`)
       .set('Authorization', `Bearer ${authToken}`)
       .send(executeData);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('message', 'Mantenimiento ejecutado exitosamente');
     expect(response.body).toHaveProperty('maintenance');
     expect(response.body.maintenance).toHaveProperty('status', 'completed');
     expect(response.body.maintenance).toHaveProperty('executedAt');
     expect(response.body.maintenance).toHaveProperty('cost', '75.50');
     expect(response.body).toHaveProperty('executionInfo');
     expect(response.body.executionInfo).toHaveProperty('assetCondition', 'good');
     expect(response.body.executionInfo).toHaveProperty('newAssetStatus', 'available');
   });

   it('should fail to execute non-existent maintenance', async () => {
     const fakeId = '00000000-0000-0000-0000-000000000000';
     const executeData = {
       note: 'Test execution',
       assetCondition: 'good'
     };

     const response = await request(app)
       .post(`/api/maintenance/${fakeId}/execute`)
       .set('Authorization', `Bearer ${authToken}`)
       .send(executeData);

     expect(response.status).toBe(404);
     expect(response.body).toHaveProperty('error', 'Mantenimiento no encontrado');
   });

   it('should fail to execute already completed maintenance', async () => {
     // Marcar mantenimiento como completado
     await scheduledMaintenance.update({
       status: 'completed',
       executedAt: new Date()
     });

     const executeData = {
       note: 'Trying to execute again',
       assetCondition: 'good'
     };

     const response = await request(app)
       .post(`/api/maintenance/${scheduledMaintenance.id}/execute`)
       .set('Authorization', `Bearer ${authToken}`)
       .send(executeData);

     expect(response.status).toBe(400);
     expect(response.body).toHaveProperty('error', 'Este mantenimiento ya fue completado');
   });

   it('should set asset to maintenance status if needs repair', async () => {
     const executeData = {
       note: 'Found issues during maintenance',
       assetCondition: 'needs_repair'
     };

     const response = await request(app)
       .post(`/api/maintenance/${scheduledMaintenance.id}/execute`)
       .set('Authorization', `Bearer ${authToken}`)
       .send(executeData);

     expect(response.status).toBe(200);
     expect(response.body.executionInfo.newAssetStatus).toBe('maintenance');

     // Verificar que el activo está en mantenimiento
     const updatedAsset = await Asset.findByPk(testAsset.id);
     expect(updatedAsset.status).toBe('maintenance');
   });

   it('should retire asset if condition is retired', async () => {
     const executeData = {
       note: 'Asset is beyond repair',
       assetCondition: 'retired'
     };

     const response = await request(app)
       .post(`/api/maintenance/${scheduledMaintenance.id}/execute`)
       .set('Authorization', `Bearer ${authToken}`)
       .send(executeData);

     expect(response.status).toBe(200);
     expect(response.body.executionInfo.newAssetStatus).toBe('retired');

     // Verificar que el activo está retirado
     const updatedAsset = await Asset.findByPk(testAsset.id);
     expect(updatedAsset.status).toBe('retired');
   });
 });

 describe('GET /api/maintenance/stats', () => {
   beforeEach(async () => {
     await Maintenance.bulkCreate([
       {
         assetId: testAsset.id,
         kind: 'preventive',
         note: 'Stats test 1',
         scheduledAt: new Date(),
         status: 'scheduled',
         performedBy: testUser.id
       },
       {
         assetId: testAsset.id,
         kind: 'corrective',
         note: 'Stats test 2',
         scheduledAt: new Date(),
         status: 'completed',
         executedAt: new Date(),
         performedBy: testUser.id
       }
     ]);
   });

   it('should get maintenance statistics', async () => {
     const response = await request(app)
       .get('/api/maintenance/stats')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('stats');
     expect(Array.isArray(response.body.stats)).toBe(true);
   });

   it('should accept custom period for statistics', async () => {
     const response = await request(app)
       .get('/api/maintenance/stats?days=60')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('stats');
   });
 });
});