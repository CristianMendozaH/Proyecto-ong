// PATH: backend/src/controllers/assets.controller.js
import { Asset, User, Loan, Maintenance } from '../models/index.js';
import { Op } from 'sequelize';
import { generateAssetQRPayload, generateQRDataURL } from '../services/qr.service.js';

// Obtener todos los activos con filtros y paginación
export const getAllAssets = async (req, res, next) => {
 try {
   const {
     page = 1,
     limit = 10,
     status,
     type,
     search
   } = req.query;
   
   const offset = (parseInt(page) - 1) * parseInt(limit);
   
   // Construir filtros
   const where = {};
   
   if (status) {
     where.status = status;
   }
   
   if (type) {
     where.type = type;
   }
   
   if (search) {
     where[Op.or] = [
       { code: { [Op.iLike]: `%${search}%` } },
       { brand: { [Op.iLike]: `%${search}%` } },
       { model: { [Op.iLike]: `%${search}%` } },
       { serialNumber: { [Op.iLike]: `%${search}%` } }
     ];
   }
   
   const { count, rows } = await Asset.findAndCountAll({
     where,
     include: [
       {
         model: User,
         as: 'registeredByUser',
         attributes: ['fullName', 'email']
       }
     ],
     offset,
     limit: parseInt(limit),
     order: [['createdAt', 'DESC']]
   });
   
   res.json({
     assets: rows,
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

// Obtener activo por ID
export const getAssetById = async (req, res, next) => {
 try {
   const { id } = req.params;
   
   const asset = await Asset.findByPk(id, {
     include: [
       {
         model: User,
         as: 'registeredByUser',
         attributes: ['fullName', 'email']
       },
       {
         model: Loan,
         as: 'loans',
         limit: 5,
         order: [['createdAt', 'DESC']]
       },
       {
         model: Maintenance,
         as: 'maintenances',
         limit: 5,
         order: [['createdAt', 'DESC']]
       }
     ]
   });
   
   if (!asset) {
     return res.status(404).json({
       error: 'Activo no encontrado'
     });
   }
   
   res.json({ asset });
   
 } catch (error) {
   next(error);
 }
};

// Crear nuevo activo
export const createAsset = async (req, res, next) => {
 try {
   const {
     code,
     type,
     brand,
     model,
     serialNumber,
     status = 'available'
   } = req.body;
   
   // Validaciones básicas
   if (!code || !type || !brand || !model) {
     return res.status(400).json({
       error: 'Código, tipo, marca y modelo son requeridos'
     });
   }
   
   // Validar tipo
   const validTypes = ['laptop', 'desktop', 'tablet', 'projector', 'camera', 'printer', 'other'];
   if (!validTypes.includes(type)) {
     return res.status(400).json({
       error: `Tipo inválido. Tipos permitidos: ${validTypes.join(', ')}`
     });
   }
   
   // Validar status
   const validStatuses = ['available', 'loaned', 'maintenance', 'retired'];
   if (!validStatuses.includes(status)) {
     return res.status(400).json({
       error: `Estado inválido. Estados permitidos: ${validStatuses.join(', ')}`
     });
   }
   
   // Crear activo
   const asset = await Asset.create({
     code: code.trim().toUpperCase(),
     type,
     brand: brand.trim(),
     model: model.trim(),
     serialNumber: serialNumber?.trim() || null,
     status,
     registeredBy: req.user.id
   });
   
   // Incluir información del usuario que lo registró
   const assetWithUser = await Asset.findByPk(asset.id, {
     include: [
       {
         model: User,
         as: 'registeredByUser',
         attributes: ['fullName', 'email']
       }
     ]
   });
   
   res.status(201).json({
     message: 'Activo creado exitosamente',
     asset: assetWithUser
   });
   
 } catch (error) {
   // Manejar errores de unicidad
   if (error.name === 'SequelizeUniqueConstraintError') {
     if (error.fields.code) {
       return res.status(409).json({
         error: 'Ya existe un activo con este código'
       });
     }
     if (error.fields.serialNumber) {
       return res.status(409).json({
         error: 'Ya existe un activo con este número de serie'
       });
     }
   }
   next(error);
 }
};

// Actualizar activo
export const updateAsset = async (req, res, next) => {
 try {
   const { id } = req.params;
   const {
     code,
     type,
     brand,
     model,
     serialNumber,
     status
   } = req.body;
   
   const asset = await Asset.findByPk(id);
   
   if (!asset) {
     return res.status(404).json({
       error: 'Activo no encontrado'
     });
   }
   
   // Validar tipo si se proporciona
   if (type) {
     const validTypes = ['laptop', 'desktop', 'tablet', 'projector', 'camera', 'printer', 'other'];
     if (!validTypes.includes(type)) {
       return res.status(400).json({
         error: `Tipo inválido. Tipos permitidos: ${validTypes.join(', ')}`
       });
     }
   }
   
   // Validar status si se proporciona
   if (status) {
     const validStatuses = ['available', 'loaned', 'maintenance', 'retired'];
     if (!validStatuses.includes(status)) {
       return res.status(400).json({
         error: `Estado inválido. Estados permitidos: ${validStatuses.join(', ')}`
       });
     }
   }
   
   // Actualizar campos proporcionados
   const updateData = {};
   if (code) updateData.code = code.trim().toUpperCase();
   if (type) updateData.type = type;
   if (brand) updateData.brand = brand.trim();
   if (model) updateData.model = model.trim();
   if (serialNumber !== undefined) updateData.serialNumber = serialNumber?.trim() || null;
   if (status) updateData.status = status;
   
   await asset.update(updateData);
   
   // Obtener activo actualizado con relaciones
   const updatedAsset = await Asset.findByPk(id, {
     include: [
       {
         model: User,
         as: 'registeredByUser',
         attributes: ['fullName', 'email']
       }
     ]
   });
   
   res.json({
     message: 'Activo actualizado exitosamente',
     asset: updatedAsset
   });
   
 } catch (error) {
   if (error.name === 'SequelizeUniqueConstraintError') {
     if (error.fields.code) {
       return res.status(409).json({
         error: 'Ya existe un activo con este código'
       });
     }
     if (error.fields.serialNumber) {
       return res.status(409).json({
         error: 'Ya existe un activo con este número de serie'
       });
     }
   }
   next(error);
 }
};

// Eliminar activo (soft delete)
export const deleteAsset = async (req, res, next) => {
 try {
   const { id } = req.params;
   
   const asset = await Asset.findByPk(id);
   
   if (!asset) {
     return res.status(404).json({
       error: 'Activo no encontrado'
     });
   }
   
   // Verificar si tiene préstamos activos
   const activeLoan = await Loan.findOne({
     where: {
       assetId: id,
       status: ['active', 'late']
     }
   });
   
   if (activeLoan) {
     return res.status(400).json({
       error: 'No se puede eliminar un activo con préstamos activos'
     });
   }
   
   // Soft delete: cambiar status a 'retired'
   await asset.update({ status: 'retired' });
   
   res.json({
     message: 'Activo marcado como retirado exitosamente'
   });
   
 } catch (error) {
   next(error);
 }
};

// Generar código QR para el activo
export const generateAssetQR = async (req, res, next) => {
 try {
   const { id } = req.params;
   const { width = 300 } = req.body;
   
   const asset = await Asset.findByPk(id);
   
   if (!asset) {
     return res.status(404).json({
       error: 'Activo no encontrado'
     });
   }
   
   // Generar payload del QR
   const payload = generateAssetQRPayload(asset);
   
   // Generar QR como Data URL
   const qrDataURL = await generateQRDataURL(payload, { width });
   
   // Opcional: guardar URL del QR en el activo
   await asset.update({ qrUrl: qrDataURL });
   
   res.json({
     message: 'Código QR generado exitosamente',
     qrCode: qrDataURL,
     payload: JSON.parse(payload)
   });
   
 } catch (error) {
   next(error);
 }
};

// Buscar activos
export const searchAssets = async (req, res, next) => {
 try {
   const { q } = req.query;
   
   if (!q || q.trim().length < 2) {
     return res.status(400).json({
       error: 'La búsqueda debe tener al menos 2 caracteres'
     });
   }
   
   const assets = await Asset.findAll({
     where: {
       [Op.and]: [
         { status: { [Op.ne]: 'retired' } },
         {
           [Op.or]: [
             { code: { [Op.iLike]: `%${q}%` } },
             { brand: { [Op.iLike]: `%${q}%` } },
             { model: { [Op.iLike]: `%${q}%` } },
             { serialNumber: { [Op.iLike]: `%${q}%` } }
           ]
         }
       ]
     },
     limit: 20,
     order: [['code', 'ASC']]
   });
   
   res.json({ assets });
   
 } catch (error) {
   next(error);
 }
};

// Estadísticas de activos
export const getAssetStats = async (req, res, next) => {
 try {
   const statusStats = await Asset.findAll({
     attributes: [
       'status',
       [Asset.sequelize.fn('COUNT', Asset.sequelize.col('id')), 'count']
     ],
     group: ['status']
   });
   
   const typeStats = await Asset.findAll({
     attributes: [
       'type',
       [Asset.sequelize.fn('COUNT', Asset.sequelize.col('id')), 'count']
     ],
     where: {
       status: { [Op.ne]: 'retired' }
     },
     group: ['type']
   });
   
   const total = await Asset.count({
     where: {
       status: { [Op.ne]: 'retired' }
     }
   });
   
   res.json({
     total,
     byStatus: statusStats,
     byType: typeStats
   });
   
 } catch (error) {
   next(error);
 }
};

export default {
 getAllAssets,
 getAssetById,
 createAsset,
 updateAsset,
 deleteAsset,
 generateAssetQR,
 searchAssets,
 getAssetStats
};