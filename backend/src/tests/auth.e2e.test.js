// PATH: backend/src/tests/auth.e2e.test.js
import request from 'supertest';
import app from '../app.js';
import { User } from '../models/index.js';

describe('Auth Endpoints', () => {
 let server;
 let testUser;

 beforeAll(async () => {
   // Crear usuario de prueba
   testUser = await User.create({
     fullName: 'Test User',
     email: 'test@example.com',
     role: 'admin',
     passwordHash: 'TestPassword123!'
   });
 });

 afterAll(async () => {
   // Limpiar datos de prueba
   if (testUser) {
     await User.destroy({ where: { id: testUser.id } });
   }
 });

 describe('POST /api/auth/login', () => {
   it('should login successfully with valid credentials', async () => {
     const response = await request(app)
       .post('/api/auth/login')
       .send({
         email: 'test@example.com',
         password: 'TestPassword123!'
       });

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('message', 'Login exitoso');
     expect(response.body).toHaveProperty('token');
     expect(response.body).toHaveProperty('user');
     expect(response.body.user).toHaveProperty('id');
     expect(response.body.user).toHaveProperty('fullName', 'Test User');
     expect(response.body.user).toHaveProperty('email', 'test@example.com');
     expect(response.body.user).toHaveProperty('role', 'admin');
     expect(response.body.user).not.toHaveProperty('passwordHash');
     expect(response.body).toHaveProperty('expiresIn', '8h');
   });

   it('should fail login with invalid email', async () => {
     const response = await request(app)
       .post('/api/auth/login')
       .send({
         email: 'nonexistent@example.com',
         password: 'TestPassword123!'
       });

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Credenciales inválidas');
     expect(response.body).not.toHaveProperty('token');
   });

   it('should fail login with invalid password', async () => {
     const response = await request(app)
       .post('/api/auth/login')
       .send({
         email: 'test@example.com',
         password: 'WrongPassword123!'
       });

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Credenciales inválidas');
     expect(response.body).not.toHaveProperty('token');
   });

   it('should fail login with missing email', async () => {
     const response = await request(app)
       .post('/api/auth/login')
       .send({
         password: 'TestPassword123!'
       });

     expect(response.status).toBe(400);
     expect(response.body).toHaveProperty('error', 'Email y contraseña son requeridos');
   });

   it('should fail login with missing password', async () => {
     const response = await request(app)
       .post('/api/auth/login')
       .send({
         email: 'test@example.com'
       });

     expect(response.status).toBe(400);
     expect(response.body).toHaveProperty('error', 'Email y contraseña son requeridos');
   });

   it('should fail login with empty credentials', async () => {
     const response = await request(app)
       .post('/api/auth/login')
       .send({
         email: '',
         password: ''
       });

     expect(response.status).toBe(400);
     expect(response.body).toHaveProperty('error', 'Email y contraseña son requeridos');
   });

   it('should fail login with invalid email format', async () => {
     const response = await request(app)
       .post('/api/auth/login')
       .send({
         email: 'invalid-email-format',
         password: 'TestPassword123!'
       });

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Credenciales inválidas');
   });

   it('should handle case insensitive email login', async () => {
     const response = await request(app)
       .post('/api/auth/login')
       .send({
         email: 'TEST@EXAMPLE.COM',
         password: 'TestPassword123!'
       });

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('message', 'Login exitoso');
     expect(response.body).toHaveProperty('token');
     expect(response.body.user.email).toBe('test@example.com');
   });
 });

 describe('POST /api/auth/seed-admin', () => {
   afterEach(async () => {
     // Limpiar admin creado en las pruebas
     await User.destroy({ where: { email: 'admin@ong.test' } });
   });

   it('should create admin user successfully in development', async () => {
     // Simular entorno de desarrollo
     const originalEnv = process.env.NODE_ENV;
     process.env.NODE_ENV = 'development';

     const response = await request(app)
       .post('/api/auth/seed-admin');

     expect(response.status).toBe(201);
     expect(response.body).toHaveProperty('message', 'Usuario administrador creado exitosamente');
     expect(response.body).toHaveProperty('user');
     expect(response.body.user).toHaveProperty('fullName', 'Admin');
     expect(response.body.user).toHaveProperty('email', 'admin@ong.test');
     expect(response.body.user).toHaveProperty('role', 'admin');
     expect(response.body).toHaveProperty('credentials');
     expect(response.body.credentials).toHaveProperty('email', 'admin@ong.test');
     expect(response.body.credentials).toHaveProperty('password', 'Admin123*');

     // Verificar que el usuario fue creado en la base de datos
     const createdAdmin = await User.findOne({ where: { email: 'admin@ong.test' } });
     expect(createdAdmin).toBeTruthy();
     expect(createdAdmin.fullName).toBe('Admin');
     expect(createdAdmin.role).toBe('admin');

     // Restaurar entorno original
     process.env.NODE_ENV = originalEnv;
   });

   it('should fail to create admin user if already exists', async () => {
     // Simular entorno de desarrollo
     const originalEnv = process.env.NODE_ENV;
     process.env.NODE_ENV = 'development';

     // Crear admin primero
     await User.create({
       fullName: 'Admin',
       email: 'admin@ong.test',
       role: 'admin',
       passwordHash: 'Admin123*'
     });

     const response = await request(app)
       .post('/api/auth/seed-admin');

     expect(response.status).toBe(409);
     expect(response.body).toHaveProperty('error', 'El usuario administrador ya existe');
     expect(response.body).toHaveProperty('email', 'admin@ong.test');

     // Restaurar entorno original
     process.env.NODE_ENV = originalEnv;
   });

   it('should fail in production environment', async () => {
     // Simular entorno de producción
     const originalEnv = process.env.NODE_ENV;
     process.env.NODE_ENV = 'production';

     const response = await request(app)
       .post('/api/auth/seed-admin');

     expect(response.status).toBe(403);
     expect(response.body).toHaveProperty('error', 'Esta función no está disponible en producción');

     // Restaurar entorno original
     process.env.NODE_ENV = originalEnv;
   });
 });

 describe('GET /api/auth/profile', () => {
   let authToken;

   beforeAll(async () => {
     // Obtener token de autenticación
     const loginResponse = await request(app)
       .post('/api/auth/login')
       .send({
         email: 'test@example.com',
         password: 'TestPassword123!'
       });
     
     authToken = loginResponse.body.token;
   });

   it('should get user profile with valid token', async () => {
     const response = await request(app)
       .get('/api/auth/profile')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('user');
     expect(response.body.user).toHaveProperty('id');
     expect(response.body.user).toHaveProperty('fullName', 'Test User');
     expect(response.body.user).toHaveProperty('email', 'test@example.com');
     expect(response.body.user).toHaveProperty('role', 'admin');
     expect(response.body.user).not.toHaveProperty('passwordHash');
   });

   it('should fail without token', async () => {
     const response = await request(app)
       .get('/api/auth/profile');

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token de acceso requerido');
   });

   it('should fail with invalid token', async () => {
     const response = await request(app)
       .get('/api/auth/profile')
       .set('Authorization', 'Bearer invalid-token');

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token inválido');
   });

   it('should fail with malformed authorization header', async () => {
     const response = await request(app)
       .get('/api/auth/profile')
       .set('Authorization', 'InvalidFormat token');

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token de acceso requerido');
   });
 });

 describe('POST /api/auth/logout', () => {
   let authToken;

   beforeAll(async () => {
     // Obtener token de autenticación
     const loginResponse = await request(app)
       .post('/api/auth/login')
       .send({
         email: 'test@example.com',
         password: 'TestPassword123!'
       });
     
     authToken = loginResponse.body.token;
   });

   it('should logout successfully with valid token', async () => {
     const response = await request(app)
       .post('/api/auth/logout')
       .set('Authorization', `Bearer ${authToken}`);

     expect(response.status).toBe(200);
     expect(response.body).toHaveProperty('message', 'Sesión cerrada exitosamente');
     expect(response.body).toHaveProperty('timestamp');
   });

   it('should fail logout without token', async () => {
     const response = await request(app)
       .post('/api/auth/logout');

     expect(response.status).toBe(401);
     expect(response.body).toHaveProperty('error', 'Token de acceso requerido');
   });
 });
});