// PATH: backend/src/controllers/loans.controller.js
import { Asset, Loan, User } from '../models/index.js';
import { Op } from 'sequelize';
import { sendLoanNotification } from '../services/mail.service.js';

// Obtener todos los préstamos con filtros y paginación
export const getAllLoans = async (req, res, next) => {
 try {
   const {
     page = 1,
     limit = 10,
     status,
     assetId,
     userId,
     search
   } = req.query;
   
   const offset = (parseInt(page) - 1) * parseInt(limit);
   
   // Construir filtros
   const where = {};
   
   if (status) {
     where.status = status;
   }
   
   if (assetId) {
     where.assetId = assetId;
   }
   
   if (userId) {
     where.userId = userId;
   }
   
   if (search) {
     where[Op.or] = [
       { userName: { [Op.iLike]: `%${search}%` } },
       { userDocument: { [Op.iLike]: `%${search}%` } }
     ];
   }
   
   const { count, rows } = await Loan.findAndCountAll({
     where,
     include: [
       {
         model: Asset,
         as: 'asset',
         attributes: ['id', 'code', 'type', 'brand', 'model', 'status']
       },
       {
         model: User,
         as: 'user',
         attributes: ['id', 'fullName', 'email'],
         required: false
       }
     ],
     offset,
     limit: parseInt(limit),
     order: [['createdAt', 'DESC']]
   });
   
   res.json({
     loans: rows,
     pagination: {
       total: count,
       page: parseInt(page),
       limit: parseInt(limit),
       totalPages: Math.ceil(count / parseInt(limit))
     }
   });
   
 } catch (error) {
   next(error);
 }
};

// Obtener préstamo por ID
export const getLoanById = async (req, res, next) => {
 try {
   const { id } = req.params;
   
   const loan = await Loan.findByPk(id, {
     include: [
       {
         model: Asset,
         as: 'asset',
         attributes: ['id', 'code', 'type', 'brand', 'model', 'status']
       },
       {
         model: User,
         as: 'user',
         attributes: ['id', 'fullName', 'email'],
         required: false
       }
     ]
   });
   
   if (!loan) {
     return res.status(404).json({
       error: 'Préstamo no encontrado'
     });
   }
   
   res.json({ loan });
   
 } catch (error) {
   next(error);
 }
};

// Crear nuevo préstamo
export const createLoan = async (req, res, next) => {
 try {
   const {
     assetId,
     userName,
     userDocument,
     userEmail,
     startDate,
     dueDate,
     notes
   } = req.body;
   
   // Validaciones básicas
   if (!assetId || !userName || !userDocument || !startDate || !dueDate) {
     return res.status(400).json({
       error: 'AssetId, nombre de usuario, documento, fecha de inicio y fecha de vencimiento son requeridos'
     });
   }
   
   // Validar fechas
   const start = new Date(startDate);
   const due = new Date(dueDate);
   const now = new Date();
   
   if (start > due) {
     return res.status(400).json({
       error: 'La fecha de vencimiento debe ser posterior a la fecha de inicio'
     });
   }
   
   if (due <= now) {
     return res.status(400).json({
       error: 'La fecha de vencimiento debe ser futura'
     });
   }
   
   // Verificar que el activo existe y está disponible
   const asset = await Asset.findByPk(assetId);
   
   if (!asset) {
     return res.status(404).json({
       error: 'Activo no encontrado'
     });
   }
   
   if (asset.status !== 'available') {
     return res.status(400).json({
       error: `El activo no está disponible para préstamo. Estado actual: ${asset.status}`
     });
   }
   
   // Verificar que no hay préstamos activos para este activo
   const activeLoan = await Loan.findOne({
     where: {
       assetId: assetId,
       status: ['active', 'late']
     }
   });
   
   if (activeLoan) {
     return res.status(409).json({
       error: 'El activo ya tiene un préstamo activo'
     });
   }
   
   // Buscar usuario registrado por email (opcional)
   let userId = null;
   if (userEmail) {
     const user = await User.findOne({
       where: { email: userEmail.toLowerCase() }
     });
     if (user) {
       userId = user.id;
     }
   }
   
   // Crear préstamo
   const loan = await Loan.create({
     assetId,
     userId,
     userName: userName.trim(),
     userDocument: userDocument.trim(),
     startDate: start,
     dueDate: due,
     status: 'active',
     notes: notes?.trim() || null
   });
   
   // Cambiar estado del activo a 'loaned'
   await asset.update({ status: 'loaned' });
   
   // Obtener préstamo con relaciones
   const loanWithRelations = await Loan.findByPk(loan.id, {
     include: [
       {
         model: Asset,
         as: 'asset',
         attributes: ['id', 'code', 'type', 'brand', 'model', 'status']
       },
       {
         model: User,
         as: 'user',
         attributes: ['id', 'fullName', 'email'],
         required: false
       }
     ]
   });
   
   // Enviar notificación por email si se proporcionó
   if (userEmail) {
     try {
       await sendLoanNotification({
         to: userEmail,
         userName: userName,
         assetCode: asset.code,
         dueDate: due
       });
     } catch (emailError) {
       console.error('Error enviando notificación de préstamo:', emailError);
       // No fallar la operación por error de email
     }
   }
   
   res.status(201).json({
     message: 'Préstamo creado exitosamente',
     loan: loanWithRelations
   });
   
 } catch (error) {
   next(error);
 }
};

// Actualizar préstamo
export const updateLoan = async (req, res, next) => {
 try {
   const { id } = req.params;
   const {
     userName,
     userDocument,
     dueDate,
     notes,
     status
   } = req.body;
   
   const loan = await Loan.findByPk(id);
   
   if (!loan) {
     return res.status(404).json({
       error: 'Préstamo no encontrado'
     });
   }
   
   // No permitir actualizar préstamos ya devueltos
   if (loan.status === 'returned') {
     return res.status(400).json({
       error: 'No se puede actualizar un préstamo ya devuelto'
     });
   }
   
   // Validar nueva fecha de vencimiento si se proporciona
   if (dueDate) {
     const due = new Date(dueDate);
     const start = new Date(loan.startDate);
     
     if (due <= start) {
       return res.status(400).json({
         error: 'La fecha de vencimiento debe ser posterior a la fecha de inicio'
       });
     }
   }
   
   // Validar status si se proporciona
   if (status) {
     const validStatuses = ['active', 'late', 'returned'];
     if (!validStatuses.includes(status)) {
       return res.status(400).json({
         error: `Estado inválido. Estados permitidos: ${validStatuses.join(', ')}`
       });
     }
   }
   
   // Actualizar campos proporcionados
   const updateData = {};
   if (userName) updateData.userName = userName.trim();
   if (userDocument) updateData.userDocument = userDocument.trim();
   if (dueDate) updateData.dueDate = new Date(dueDate);
   if (notes !== undefined) updateData.notes = notes?.trim() || null;
   if (status) updateData.status = status;
   
   await loan.update(updateData);
   
   // Obtener préstamo actualizado con relaciones
   const updatedLoan = await Loan.findByPk(id, {
     include: [
       {
         model: Asset,
         as: 'asset',
         attributes: ['id', 'code', 'type', 'brand', 'model', 'status']
       },
       {
         model: User,
         as: 'user',
         attributes: ['id', 'fullName', 'email'],
         required: false
       }
     ]
   });
   
   res.json({
     message: 'Préstamo actualizado exitosamente',
     loan: updatedLoan
   });
   
 } catch (error) {
   next(error);
 }
};

// Obtener préstamos por activo
export const getLoansByAsset = async (req, res, next) => {
 try {
   const { assetId } = req.params;
   
   const loans = await Loan.findAll({
     where: { assetId },
     include: [
       {
         model: User,
         as: 'user',
         attributes: ['id', 'fullName', 'email'],
         required: false
       }
     ],
     order: [['createdAt', 'DESC']]
   });
   
   res.json({ loans });
   
 } catch (error) {
   next(error);
 }
};

// Obtener préstamos por usuario
export const getLoansByUser = async (req, res, next) => {
 try {
   const { userId } = req.params;
   
   const loans = await Loan.findAll({
     where: { userId },
     include: [
       {
         model: Asset,
         as: 'asset',
         attributes: ['id', 'code', 'type', 'brand', 'model', 'status']
       }
     ],
     order: [['createdAt', 'DESC']]
   });
   
   res.json({ loans });
   
 } catch (error) {
   next(error);
 }
};

// Obtener préstamos vencidos
export const getOverdueLoans = async (req, res, next) => {
 try {
   const now = new Date();
   
   const overdueLoans = await Loan.findAll({
     where: {
       status: ['active', 'late'],
       dueDate: {
         [Op.lt]: now
       }
     },
     include: [
       {
         model: Asset,
         as: 'asset',
         attributes: ['id', 'code', 'type', 'brand', 'model']
       },
       {
         model: User,
         as: 'user',
         attributes: ['id', 'fullName', 'email'],
         required: false
       }
     ],
     order: [['dueDate', 'ASC']]
   });
   
   // Actualizar status a 'late' si es necesario
   for (const loan of overdueLoans) {
     if (loan.status === 'active') {
       await loan.update({ status: 'late' });
     }
   }
   
   res.json({ 
     overdueLoans,
     count: overdueLoans.length 
   });
   
 } catch (error) {
   next(error);
 }
};

// Estadísticas de préstamos
export const getLoanStats = async (req, res, next) => {
 try {
   const statusStats = await Loan.findAll({
     attributes: [
       'status',
       [Loan.sequelize.fn('COUNT', Loan.sequelize.col('id')), 'count']
     ],
     group: ['status']
   });
   
   const totalLoans = await Loan.count();
   const activeLoans = await Loan.count({
     where: { status: ['active', 'late'] }
   });
   
   const overdueCount = await Loan.count({
     where: {
       status: ['active', 'late'],
       dueDate: {
         [Op.lt]: new Date()
       }
     }
   });
   
   res.json({
     total: totalLoans,
     active: activeLoans,
     overdue: overdueCount,
     byStatus: statusStats
   });
   
 } catch (error) {
   next(error);
 }
};

export default {
 getAllLoans,
 getLoanById,
 createLoan,
 updateLoan,
 getLoansByAsset,
 getLoansByUser,
 getOverdueLoans,
 getLoanStats
};