// PATH: backend/src/controllers/returns.controller.js
import { Asset, Loan, User } from '../models/index.js';
import { Op } from 'sequelize';
import path from 'path';

// Procesar devolución de un préstamo
export const processReturn = async (req, res, next) => {
 try {
   const { loanId } = req.params;
   const {
     conditionOnReturn,
     notes,
     damageCost = 0
   } = req.body;
   
   // Validaciones básicas
   if (!conditionOnReturn) {
     return res.status(400).json({
       error: 'La condición de devolución es requerida'
     });
   }
   
   // Buscar préstamo con sus relaciones
   const loan = await Loan.findByPk(loanId, {
     include: [
       {
         model: Asset,
         as: 'asset'
       },
       {
         model: User,
         as: 'user',
         required: false
       }
     ]
   });
   
   if (!loan) {
     return res.status(404).json({
       error: 'Préstamo no encontrado'
     });
   }
   
   // Verificar que el préstamo no esté ya devuelto
   if (loan.status === 'returned') {
     return res.status(400).json({
       error: 'Este préstamo ya fue devuelto'
     });
   }
   
   const returnDate = new Date();
   
   // Actualizar préstamo con información de devolución
   await loan.update({
     returnDate: returnDate,
     conditionOnReturn: conditionOnReturn.trim(),
     status: 'returned',
     notes: notes?.trim() || loan.notes
   });
   
   // Cambiar estado del activo según la condición
   let newAssetStatus = 'available';
   if (conditionOnReturn.toLowerCase().includes('dañado') || 
       conditionOnReturn.toLowerCase().includes('reparar') ||
       parseFloat(damageCost) > 0) {
     newAssetStatus = 'maintenance';
   }
   
   await loan.asset.update({ status: newAssetStatus });
   
   // Obtener préstamo actualizado
   const updatedLoan = await Loan.findByPk(loanId, {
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
   
   // Calcular días de retraso si aplica
   const daysOverdue = loan.daysOverdue();
   
   res.json({
     message: 'Devolución procesada exitosamente',
     loan: updatedLoan,
     returnInfo: {
       returnDate: returnDate,
       wasOverdue: daysOverdue > 0,
       daysOverdue: daysOverdue,
       assetStatus: newAssetStatus,
       photoUploaded: !!req.file
     }
   });
   
 } catch (error) {
   next(error);
 }
};

// Obtener historial de devoluciones
export const getReturnHistory = async (req, res, next) => {
 try {
   const {
     page = 1,
     limit = 10,
     startDate,
     endDate,
     assetId,
     condition
   } = req.query;
   
   const offset = (parseInt(page) - 1) * parseInt(limit);
   
   // Construir filtros
   const where = {
     status: 'returned',
     returnDate: { [Op.ne]: null }
   };
   
   if (startDate && endDate) {
     where.returnDate = {
       [Op.between]: [new Date(startDate), new Date(endDate)]
     };
   } else if (startDate) {
     where.returnDate = {
       [Op.gte]: new Date(startDate)
     };
   } else if (endDate) {
     where.returnDate = {
       [Op.lte]: new Date(endDate)
     };
   }
   
   if (assetId) {
     where.assetId = assetId;
   }
   
   if (condition) {
     where.conditionOnReturn = {
       [Op.iLike]: `%${condition}%`
     };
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
     order: [['returnDate', 'DESC']]
   });
   
   res.json({
     returns: rows,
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

// Obtener devolución por ID
export const getReturnById = async (req, res, next) => {
 try {
   const { id } = req.params;
   
   const returnLoan = await Loan.findOne({
     where: {
       id: id,
       status: 'returned'
     },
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
   
   if (!returnLoan) {
     return res.status(404).json({
       error: 'Devolución no encontrada'
     });
   }
   
   res.json({ return: returnLoan });
   
 } catch (error) {
   next(error);
 }
};

// Obtener devoluciones pendientes (préstamos activos)
export const getPendingReturns = async (req, res, next) => {
 try {
   const {
     overdue = false,
     dueInDays = null
   } = req.query;
   
   const where = {
     status: ['active', 'late']
   };
   
   if (overdue === 'true') {
     where.dueDate = {
       [Op.lt]: new Date()
     };
   } else if (dueInDays) {
     const futureDate = new Date();
     futureDate.setDate(futureDate.getDate() + parseInt(dueInDays));
     
     where.dueDate = {
       [Op.lte]: futureDate,
       [Op.gte]: new Date()
     };
   }
   
   const pendingReturns = await Loan.findAll({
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
     order: [['dueDate', 'ASC']]
   });
   
   // Agregar información de días vencidos
   const enrichedReturns = pendingReturns.map(loan => {
     const loanObj = loan.toJSON();
     loanObj.daysOverdue = loan.daysOverdue();
     loanObj.isOverdue = loan.isOverdue();
     return loanObj;
   });
   
   res.json({
     pendingReturns: enrichedReturns,
     count: pendingReturns.length
   });
   
 } catch (error) {
   next(error);
 }
};

// Estadísticas de devoluciones
export const getReturnStats = async (req, res, next) => {
 try {
   const { days = 30 } = req.query;
   const startDate = new Date();
   startDate.setDate(startDate.getDate() - parseInt(days));
   
   // Devoluciones en el período
   const returnsInPeriod = await Loan.count({
     where: {
       status: 'returned',
       returnDate: {
         [Op.gte]: startDate
       }
     }
   });
   
   // Devoluciones a tiempo vs tarde
   const onTimeReturns = await Loan.count({
     where: {
       status: 'returned',
       returnDate: {
         [Op.gte]: startDate,
         [Op.lte]: Loan.sequelize.col('dueDate')
       }
     }
   });
   
   const lateReturns = await Loan.count({
     where: {
       status: 'returned',
       returnDate: {
         [Op.gte]: startDate,
         [Op.gt]: Loan.sequelize.col('dueDate')
       }
     }
   });
   
   // Condiciones de devolución más comunes
   const conditionStats = await Loan.findAll({
     attributes: [
       'conditionOnReturn',
       [Loan.sequelize.fn('COUNT', Loan.sequelize.col('id')), 'count']
     ],
     where: {
       status: 'returned',
       returnDate: {
         [Op.gte]: startDate
       }
     },
     group: ['conditionOnReturn'],
     order: [[Loan.sequelize.fn('COUNT', Loan.sequelize.col('id')), 'DESC']],
     limit: 10
   });
   
   // Préstamos actualmente pendientes
   const pendingCount = await Loan.count({
     where: {
       status: ['active', 'late']
     }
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
     period: {
       days: parseInt(days),
       totalReturns: returnsInPeriod,
       onTime: onTimeReturns,
       late: lateReturns,
       onTimePercentage: returnsInPeriod > 0 ? ((onTimeReturns / returnsInPeriod) * 100).toFixed(2) : 0
     },
     current: {
       pending: pendingCount,
       overdue: overdueCount
     },
     conditionStats: conditionStats
   });
   
 } catch (error) {
   next(error);
 }
};

// Procesar múltiples devoluciones en lote
export const bulkProcessReturns = async (req, res, next) => {
 try {
   const { returns } = req.body;
   
   if (!Array.isArray(returns) || returns.length === 0) {
     return res.status(400).json({
       error: 'Se requiere un array de devoluciones'
     });
   }
   
   const results = [];
   const errors = [];
   
   for (const returnData of returns) {
     try {
       const { loanId, conditionOnReturn, notes } = returnData;
       
       const loan = await Loan.findByPk(loanId, {
         include: [{ model: Asset, as: 'asset' }]
       });
       
       if (!loan) {
         errors.push({ loanId, error: 'Préstamo no encontrado' });
         continue;
       }
       
       if (loan.status === 'returned') {
         errors.push({ loanId, error: 'Préstamo ya devuelto' });
         continue;
       }
       
       const returnDate = new Date();
       
       await loan.update({
         returnDate: returnDate,
         conditionOnReturn: conditionOnReturn.trim(),
         status: 'returned',
         notes: notes?.trim() || loan.notes
       });
       
       // Determinar estado del activo
       let newAssetStatus = 'available';
       if (conditionOnReturn.toLowerCase().includes('dañado') || 
           conditionOnReturn.toLowerCase().includes('reparar')) {
         newAssetStatus = 'maintenance';
       }
       
       await loan.asset.update({ status: newAssetStatus });
       
       results.push({
         loanId,
         success: true,
         returnDate,
         assetStatus: newAssetStatus
       });
       
     } catch (error) {
       errors.push({ 
         loanId: returnData.loanId || 'unknown', 
         error: error.message 
       });
     }
   }
   
   res.json({
     message: 'Procesamiento de devoluciones completado',
     successful: results.length,
     failed: errors.length,
     results,
     errors
   });
   
 } catch (error) {
   next(error);
 }
};

export default {
 processReturn,
 getReturnHistory,
 getReturnById,
 getPendingReturns,
 getReturnStats,
 bulkProcessReturns
};