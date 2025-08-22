// PATH: backend/src/tests/assets.e2e.test.js
import request from 'supertest';
import app from '../app.js';
import { User, Asset } from '../models/index.js';

describe('Assets Endpoints', () => {
 let authToken;
 let testUser;
 let testAsset;

 beforeAll(async () => {
   // Crear usuario de prueba para autenticación
   testUser = await User.create({
     fullName: 'Test User',
     email: 'assets-test@example.com',
     role: 'admin',
     passwordHash: 'TestPassword123!'
   });

   // Obtener token de autenticación
   const loginResponse = await request(app)
     .post('/api/auth/login')
     .send({
       email: 'assets-test@example.com',
       password: 'TestPassword123!'
     });
   
   authToken = loginResponse.body.token;
 });

 afterAll(async () => {
   // Limpiar datos de prueba
   if (testAsset) {
     await Asset.destroy({ where: { id: testAsset.id } });
   }
   if (testUser) {
     await User.destroy({ where: { id: testUser.id } });
   }
 });

 afterEach(async () => {
   // Limpiar activos creados en las pruebas
   await Asset.destroy({ 
     where: { 
       code: { 
         [Asset.sequelize.Op.like]: 'TEST-%' 
       } 
     } 
   });
 });

 describe('POST /api/assets', () => {
   it('should create asset successfully with valid data', async () => {
     const assetData = {
       code: 'TEST-LAPTOP-001',
       type: 'laptop',
       brand: 'Dell',
       model: 'Inspiron 15',
       serialNumber: 'SN123456789',
       status: 'available'
     };

     const response = await request(app)
       .post('/api/assets')
       .set('Authorization', `Bearer ${authToken}`)
       .send(assetData);

     expect(response.status).toBe(201);
     expect(response.body).toHaveProperty('message', 'Activo creado exitosamente');
     expect(response.body).toHaveProperty('asset');
     expect(response.body.asset).toHaveProperty('id');
     expect(response.body.asset).toHaveProperty('code', 'TEST-LAPTOP-001');
     expect(response.body.asset).toHaveProperty('type', 'laptop');
     expect(response.body.asset).toHaveProperty('brand', 'Dell');
     expect(response.body.asset).toHaveProperty('model', 'Inspiron 15');
     expect(response.body.asset).toHaveProperty('serialNumber', 'SN123456789');
     expect(response.body.asset).toHaveProperty('status', 'available');
     expect(response.body.asset).toHaveProperty('registeredBy', testUser.id);
     expect(response.body.asset).toHaveProperty('registeredByUser');
     expect(response.body.asset.registeredByUser).toHaveProperty('fullName', 'Test User');

     testAsset = response.body.asset;
   });

   it('should fail to create asset without authentication', async () => {
     const assetData = {
       code: 'TEST-LAPTOP-002',
       type: 'laptop',
       brand: 'HP',
       model: 'EliteBook'
     };

     const response = await request(app)
       .post('/api/assets')
       .send(assetData);

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token de acceso requerido');
   });

   it('should fail to create asset with missing required fields', async () => {
     const assetData = {
       type: 'laptop',
       brand: 'HP'
       // Missing code and model
     };

     const response = await request(app)
       .post('/api/assets')
       .set('Authorization', `Bearer ${authToken}`)
       .send(assetData);

     expect(response.status).toBe(400);
     expect(response.body).toHaveProperty('error', 'Código, tipo, marca y modelo son requeridos');
   });

   it('should fail to create asset with invalid type', async () => {
     const assetData = {
       code: 'TEST-INVALID-001',
       type: 'invalid-type',
       brand: 'Dell',
       model: 'Test Model'
     };

     const response = await request(app)
       .post('/api/assets')
       .set('Authorization', `Bearer ${authToken}`)
       .send(assetData);

     expect(response.status).toBe(400);
     expect(response.body.error).toContain('Tipo inválido');
   });

   it('should fail to create asset with invalid status', async () => {
     const assetData = {
       code: 'TEST-INVALID-002',
       type: 'laptop',
       brand: 'Dell',
       model: 'Test Model',
       status: 'invalid-status'
     };

     const response = await request(app)
       .post('/api/assets')
       .set('Authorization', `Bearer ${authToken}`)
       .send(assetData);

     expect(response.status).toBe(400);
     expect(response.body.error).toContain('Estado inválido');
   });

   it('should fail to create asset with duplicate code', async () => {
     // Crear primer activo
     const firstAsset = {
       code: 'TEST-DUPLICATE-001',
       type: 'laptop',
       brand: 'Dell',
       model: 'First Model'
     };

     await request(app)
       .post('/api/assets')
       .set('Authorization', `Bearer ${authToken}`)
       .send(firstAsset);

     // Intentar crear segundo activo con mismo código
     const duplicateAsset = {
       code: 'TEST-DUPLICATE-001',
       type: 'desktop',
       brand: 'HP',
       model: 'Second Model'
     };

     const response = await request(app)
       .post('/api/assets')
       .set('Authorization', `Bearer ${authToken}`)
       .send(duplicateAsset);

     expect(response.status).toBe(409);
     expect(response.body).toHaveProperty('error', 'Ya existe un activo con este código');
   });

   it('should create asset with uppercase code', async () => {
     const assetData = {
       code: 'test-lowercase-001',
       type: 'tablet',
       brand: 'Apple',
       model: 'iPad'
     };

     const response = await request(app)
       .post('/api/assets')
       .set('Authorization', `Bearer ${authToken}`)
       .send(assetData);

     expect(response.status).toBe(201);
     expect(response.body.asset.code).toBe('TEST-LOWERCASE-001');
   });

   it('should create asset without serial number', async () => {
     const assetData = {
       code: 'TEST-NO-SERIAL-001',
       type: 'projector',
       brand: 'Epson',
       model: 'PowerLite'
     };

     const response = await request(app)
       .post('/api/assets')
       .set('Authorization', `Bearer ${authToken}`)
       .send(assetData);

     expect(response.status).toBe(201);
     expect(response.body.asset.serialNumber).toBeNull();
   });
 });

 describe('GET /api/assets', () => {
   beforeEach(async () => {
     // Crear algunos activos de prueba
     await Asset.bulkCreate([
       {
         code: 'TEST-GET-001',
         type: 'laptop',
         brand: 'Dell',
         model: 'Latitude',
         status: 'available',
         registeredBy: testUser.id
       },
       {
         code: 'TEST-GET-002',
         type: 'desktop',
         brand: 'HP',
         model: 'EliteDesk',
         status: 'loaned',
         registeredBy: testUser.id
       },
       {
         code: 'TEST-GET-003',
         type: 'tablet',
         brand: 'Apple',
         model: 'iPad',
         status: 'maintenance',
         registeredBy: testUser.id
       }
     ]);
   });

   it('should get all assets with authentication', async () => {
     const response = await request(app)
       .get('/api/assets')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('assets');
     expect(response.body).toHaveProperty('pagination');
     expect(Array.isArray(response.body.assets)).toBe(true);
     expect(response.body.assets.length).toBeGreaterThanOrEqual(3);
     expect(response.body.pagination).toHaveProperty('total');
     expect(response.body.pagination).toHaveProperty('page');
     expect(response.body.pagination).toHaveProperty('limit');
     expect(response.body.pagination).toHaveProperty('totalPages');
   });

   it('should fail to get assets without authentication', async () => {
     const response = await request(app)
       .get('/api/assets');

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token de acceso requerido');
   });

   it('should filter assets by status', async () => {
     const response = await request(app)
       .get('/api/assets?status=available')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body.assets.every(asset => asset.status === 'available')).toBe(true);
   });

   it('should filter assets by type', async () => {
     const response = await request(app)
       .get('/api/assets?type=laptop')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body.assets.every(asset => asset.type === 'laptop')).toBe(true);
   });

   it('should search assets by code', async () => {
     const response = await request(app)
       .get('/api/assets?search=TEST-GET-001')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body.assets.some(asset => asset.code.includes('TEST-GET-001'))).toBe(true);
   });

   it('should paginate assets correctly', async () => {
     const response = await request(app)
       .get('/api/assets?page=1&limit=2')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body.assets.length).toBeLessThanOrEqual(2);
     expect(response.body.pagination.page).toBe(1);
     expect(response.body.pagination.limit).toBe(2);
   });

   it('should include registered user information', async () => {
     const response = await request(app)
       .get('/api/assets')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     const asset = response.body.assets.find(a => a.code.startsWith('TEST-GET-'));
     expect(asset).toHaveProperty('registeredByUser');
     expect(asset.registeredByUser).toHaveProperty('fullName');
     expect(asset.registeredByUser).toHaveProperty('email');
   });
 });

 describe('GET /api/assets/:id', () => {
   let createdAsset;

   beforeEach(async () => {
     createdAsset = await Asset.create({
       code: 'TEST-DETAIL-001',
       type: 'laptop',
       brand: 'Dell',
       model: 'Inspiron',
       serialNumber: 'SN987654321',
       status: 'available',
       registeredBy: testUser.id
     });
   });

   it('should get asset by id with authentication', async () => {
     const response = await request(app)
       .get(`/api/assets/${createdAsset.id}`)
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('asset');
     expect(response.body.asset).toHaveProperty('id', createdAsset.id);
     expect(response.body.asset).toHaveProperty('code', 'TEST-DETAIL-001');
     expect(response.body.asset).toHaveProperty('registeredByUser');
     expect(response.body.asset).toHaveProperty('loans');
     expect(response.body.asset).toHaveProperty('maintenances');
   });

   it('should return 404 for non-existent asset', async () => {
     const fakeId = '00000000-0000-0000-0000-000000000000';
     const response = await request(app)
       .get(`/api/assets/${fakeId}`)
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(404);
     expect(response.body).toHaveProperty('error', 'Activo no encontrado');
   });

   it('should fail without authentication', async () => {
     const response = await request(app)
       .get(`/api/assets/${createdAsset.id}`);

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token de acceso requerido');
   });
 });

 describe('GET /api/assets/search', () => {
   beforeEach(async () => {
     await Asset.create({
       code: 'SEARCH-TEST-001',
       type: 'laptop',
       brand: 'Dell',
       model: 'XPS 13',
       serialNumber: 'DELXPS001',
       status: 'available',
       registeredBy: testUser.id
     });
   });

   it('should search assets with query parameter', async () => {
     const response = await request(app)
       .get('/api/assets/search?q=SEARCH-TEST')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('assets');
     expect(Array.isArray(response.body.assets)).toBe(true);
     expect(response.body.assets.some(asset => asset.code.includes('SEARCH-TEST'))).toBe(true);
   });

   it('should fail search with short query', async () => {
     const response = await request(app)
       .get('/api/assets/search?q=X')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(400);
     expect(response.body).toHaveProperty('error', 'La búsqueda debe tener al menos 2 caracteres');
   });

   it('should return empty results for non-matching query', async () => {
     const response = await request(app)
       .get('/api/assets/search?q=NONEXISTENT')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body.assets).toHaveLength(0);
   });
 });

 describe('GET /api/assets/stats', () => {
   beforeEach(async () => {
     await Asset.bulkCreate([
       { code: 'STATS-001', type: 'laptop', brand: 'Dell', model: 'Test', status: 'available', registeredBy: testUser.id },
       { code: 'STATS-002', type: 'laptop', brand: 'HP', model: 'Test', status: 'loaned', registeredBy: testUser.id },
       { code: 'STATS-003', type: 'desktop', brand: 'Dell', model: 'Test', status: 'available', registeredBy: testUser.id }
     ]);
   });

   it('should get asset statistics', async () => {
     const response = await request(app)
       .get('/api/assets/stats')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('total');
     expect(response.body).toHaveProperty('byStatus');
     expect(response.body).toHaveProperty('byType');
     expect(Array.isArray(response.body.byStatus)).toBe(true);
     expect(Array.isArray(response.body.byType)).toBe(true);
     expect(typeof response.body.total).toBe('number');
   });

   it('should fail without authentication', async () => {
     const response = await request(app)
       .get('/api/assets/stats');

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token de acceso requerido');
   });
 });
});