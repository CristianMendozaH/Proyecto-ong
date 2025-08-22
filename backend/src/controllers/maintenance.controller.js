// PATH: backend/src/controllers/maintenance.controller.js
import { Asset, Maintenance, User } from '../models/index.js';
import { Op } from 'sequelize';
import { getPredictiveSuggestions, createPredictiveMaintenance, getMaintenanceStats } from '../services/maintenance.service.js';
import { sendMaintenanceNotification } from '../services/mail.service.js';

// Obtener todos los mantenimientos con filtros y paginación
export const getAllMaintenances = async (req, res, next) => {
 try {
   const {
     page = 1,
     limit = 10,
     status,
     kind,
     assetId,
     scheduled = false
   } = req.query;
   
   const offset = (parseInt(page) - 1) * parseInt(limit);
   
   // Construir filtros
   const where = {};
   
   if (status) {
     where.status = status;
   }
   
   if (kind) {
     where.kind = kind;
   }
   
   if (assetId) {
     where.assetId = assetId;
   }
   
   if (scheduled === 'true') {
     where.status = 'scheduled';
     where.scheduledAt = {
       [Op.lte]: new Date()
     };
   }
   
   const { count, rows } = await Maintenance.findAndCountAll({
     where,
     include: [
       {
         model: Asset,
         as: 'asset',
         attributes: ['id', 'code', 'type', 'brand', 'model', 'status']
       },
       {
         model: User,
         as: 'technician',
         attributes: ['id', 'fullName', 'email'],
         required: false
       }
     ],
     offset,
     limit: parseInt(limit),
     order: [['scheduledAt', 'DESC']]
   });
   
   res.json({
     maintenances: rows,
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

// Obtener mantenimiento por ID
export const getMaintenanceById = async (req, res, next) => {
 try {
   const { id } = req.params;
   
   const maintenance = await Maintenance.findByPk(id, {
     include: [
       {
         model: Asset,
         as: 'asset',
         attributes: ['id', 'code', 'type', 'brand', 'model', 'status']
       },
       {
         model: User,
         as: 'technician',
         attributes: ['id', 'fullName', 'email'],
         required: false
       }
     ]
   });
   
   if (!maintenance) {
     return res.status(404).json({
       error: 'Mantenimiento no encontrado'
     });
   }
   
   res.json({ maintenance });
   
 } catch (error) {
   next(error);
 }
};

// Crear nuevo mantenimiento
export const createMaintenance = async (req, res, next) => {
 try {
   const {
     assetId,
     kind,
     note,
     scheduledAt,
     cost = null
   } = req.body;
   
   // Validaciones básicas
   if (!assetId || !kind || !note || !scheduledAt) {
     return res.status(400).json({
       error: 'AssetId, tipo, nota y fecha programada son requeridos'
     });
   }
   
   // Validar tipo de mantenimiento
   const validKinds = ['preventive', 'corrective', 'predictive'];
   if (!validKinds.includes(kind)) {
     return res.status(400).json({
       error: `Tipo de mantenimiento inválido. Tipos permitidos: ${validKinds.join(', ')}`
     });
   }
   
   // Verificar que el activo existe
   const asset = await Asset.findByPk(assetId);
   
   if (!asset) {
     return res.status(404).json({
       error: 'Activo no encontrado'
     });
   }
   
   // Validar fecha programada
   const scheduled = new Date(scheduledAt);
   if (scheduled <= new Date()) {
     return res.status(400).json({
       error: 'La fecha programada debe ser futura'
     });
   }
   
   // Crear mantenimiento
   const maintenance = await Maintenance.create({
     assetId,
     kind,
     note: note.trim(),
     scheduledAt: scheduled,
     cost: cost ? parseFloat(cost) : null,
     performedBy: req.user.id,
     status: 'scheduled'
   });
   
   // Obtener mantenimiento con relaciones
   const maintenanceWithRelations = await Maintenance.findByPk(maintenance.id, {
     include: [
       {
         model: Asset,
         as: 'asset',
         attributes: ['id', 'code', 'type', 'brand', 'model', 'status']
       },
       {
         model: User,
         as: 'technician',
         attributes: ['id', 'fullName', 'email']
       }
     ]
   });
   
   // Enviar notificación por email
   try {
     await sendMaintenanceNotification({
       to: req.user.email,
       assetCode: asset.code,
       maintenanceType: kind,
       scheduledDate: scheduled
     });
   } catch (emailError) {
     console.error('Error enviando notificación de mantenimiento:', emailError);
     // No fallar la operación por error de email
   }
   
   res.status(201).json({
     message: 'Mantenimiento programado exitosamente',
     maintenance: maintenanceWithRelations
   });
   
 } catch (error) {
   next(error);
 }
};

// Actualizar mantenimiento
export const updateMaintenance = async (req, res, next) => {
 try {
   const { id } = req.params;
   const {
     note,
     scheduledAt,
     cost,
     status
   } = req.body;
   
   const maintenance = await Maintenance.findByPk(id);
   
   if (!maintenance) {
     return res.status(404).json({
       error: 'Mantenimiento no encontrado'
     });
   }
   
   // No permitir actualizar mantenimientos completados o cancelados
   if (maintenance.status === 'completed' || maintenance.status === 'cancelled') {
     return res.status(400).json({
       error: 'No se puede actualizar un mantenimiento completado o cancelado'
     });
   }
   
   // Validar nueva fecha programada si se proporciona
   if (scheduledAt) {
     const scheduled = new Date(scheduledAt);
     if (scheduled <= new Date() && status !== 'in_progress') {
       return res.status(400).json({
         error: 'La fecha programada debe ser futura'
       });
     }
   }
   
   // Validar status si se proporciona
   if (status) {
     const validStatuses = ['scheduled', 'in_progress', 'completed', 'cancelled'];
     if (!validStatuses.includes(status)) {
       return res.status(400).json({
         error: `Estado inválido. Estados permitidos: ${validStatuses.join(', ')}`
       });
     }
   }
   
   // Actualizar campos proporcionados
   const updateData = {};
   if (note) updateData.note = note.trim();
   if (scheduledAt) updateData.scheduledAt = new Date(scheduledAt);
   if (cost !== undefined) updateData.cost = cost ? parseFloat(cost) : null;
   if (status) updateData.status = status;
   
   await maintenance.update(updateData);
   
   // Obtener mantenimiento actualizado con relaciones
   const updatedMaintenance = await Maintenance.findByPk(id, {
     include: [
       {
         model: Asset,
         as: 'asset',
         attributes: ['id', 'code', 'type', 'brand', 'model', 'status']
       },
       {
         model: User,
         as: 'technician',
         attributes: ['id', 'fullName', 'email']
       }
     ]
   });
   
   res.json({
     message: 'Mantenimiento actualizado exitosamente',
     maintenance: updatedMaintenance
   });
   
 } catch (error) {
   next(error);
 }
};

// Ejecutar mantenimiento (marcar como completado)
export const executeMaintenance = async (req, res, next) => {
 try {
   const { id } = req.params;
   const {
     note,
     cost,
     assetCondition = 'good'
   } = req.body;
   
   const maintenance = await Maintenance.findByPk(id, {
     include: [
       {
         model: Asset,
         as: 'asset'
       }
     ]
   });
   
   if (!maintenance) {
     return res.status(404).json({
       error: 'Mantenimiento no encontrado'
     });
   }
   
   if (maintenance.status === 'completed') {
     return res.status(400).json({
       error: 'Este mantenimiento ya fue completado'
     });
   }
   
   if (maintenance.status === 'cancelled') {
     return res.status(400).json({
       error: 'No se puede ejecutar un mantenimiento cancelado'
     });
   }
   
   const executedAt = new Date();
   
   // Actualizar mantenimiento
   const updateData = {
     status: 'completed',
     executedAt: executedAt,
     performedBy: req.user.id
   };
   
   if (note) updateData.note = `${maintenance.note}\n\nEjecución: ${note.trim()}`;
   if (cost !== undefined) updateData.cost = cost ? parseFloat(cost) : maintenance.cost;
   
   await maintenance.update(updateData);
   
   // Actualizar estado del activo según la condición
   let newAssetStatus = 'available';
   if (assetCondition === 'needs_repair') {
     newAssetStatus = 'maintenance';
   } else if (assetCondition === 'retired') {
     newAssetStatus = 'retired';
   }
   
   await maintenance.asset.update({ status: newAssetStatus });
   
   // Obtener mantenimiento actualizado
   const updatedMaintenance = await Maintenance.findByPk(id, {
     include: [
       {
         model: Asset,
         as: 'asset',
         attributes: ['id', 'code', 'type', 'brand', 'model', 'status']
       },
       {
         model: User,
         as: 'technician',
         attributes: ['id', 'fullName', 'email']
       }
     ]
   });
   
   res.json({
     message: 'Mantenimiento ejecutado exitosamente',
     maintenance: updatedMaintenance,
     executionInfo: {
       executedAt: executedAt,
       assetCondition: assetCondition,
       newAssetStatus: newAssetStatus,
       photoUploaded: !!req.file
     }
   });
   
 } catch (error) {
   next(error);
 }
};

// Cancelar mantenimiento
export const cancelMaintenance = async (req, res, next) => {
 try {
   const { id } = req.params;
   const { reason } = req.body;
   
   const maintenance = await Maintenance.findByPk(id);
   
   if (!maintenance) {
     return res.status(404).json({
       error: 'Mantenimiento no encontrado'
     });
   }
   
   if (maintenance.status === 'completed') {
     return res.status(400).json({
       error: 'No se puede cancelar un mantenimiento completado'
     });
   }
   
   if (maintenance.status === 'cancelled') {
     return res.status(400).json({
       error: 'Este mantenimiento ya está cancelado'
     });
   }
   
   // Actualizar mantenimiento
   const updateData = {
     status: 'cancelled'
   };
   
   if (reason) {
     updateData.note = `${maintenance.note}\n\nCancelado: ${reason.trim()}`;
   }
   
   await maintenance.update(updateData);
   
   res.json({
     message: 'Mantenimiento cancelado exitosamente'
   });
   
 } catch (error) {
   next(error);
 }
};

// Obtener sugerencias predictivas
export const getPredictiveSuggestions = async (req, res, next) => {
 try {
   const {
     days = 30,
     count = 5,
     grace = 90
   } = req.query;
   
   const suggestions = await getPredictiveSuggestions({
     days: parseInt(days),
     count: parseInt(count),
     grace: parseInt(grace)
   });
   
   res.json(suggestions);
   
 } catch (error) {
   next(error);
 }
};

// Obtener mantenimientos por activo
export const getMaintenancesByAsset = async (req, res, next) => {
 try {
   const { assetId } = req.params;
   
   const maintenances = await Maintenance.findAll({
     where: { assetId },
     include: [
       {
         model: User,
         as: 'technician',
         attributes: ['id', 'fullName', 'email'],
         required: false
       }
     ],
     order: [['scheduledAt', 'DESC']]
   });
   
   res.json({ maintenances });
   
 } catch (error) {
   next(error);
 }
};

// Estadísticas de mantenimientos (wrapper del service)
export const getMaintenanceStatsController = async (req, res, next) => {
 try {
   const { days = 30 } = req.query;
   
   const stats = await getMaintenanceStats(parseInt(days));
   
   res.json({ stats });
   
 } catch (error) {
   next(error);
 }
};

export default {
 getAllMaintenances,
 getMaintenanceById,
 createMaintenance,
 updateMaintenance,
 executeMaintenance,
 cancelMaintenance,
 getPredictiveSuggestions,
 getMaintenancesByAsset,
 getMaintenanceStats: getMaintenanceStatsController
};