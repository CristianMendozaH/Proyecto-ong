// PATH: backend/src/services/maintenance.service.js
import { Asset, Loan, Maintenance } from '../models/index.js';
import { Op } from 'sequelize';

// Obtener sugerencias de mantenimiento predictivo
export const getPredictiveSuggestions = async (options = {}) => {
 const {
   days = 30,           // Período de análisis para préstamos frecuentes
   count = 5,           // Número mínimo de préstamos para considerar uso intensivo
   grace = 90           // Días sin mantenimiento para sugerirlo
 } = options;
 
 try {
   const now = new Date();
   const analysisStartDate = new Date(now.getTime() - (days * 24 * 60 * 60 * 1000));
   const lastMaintenanceDate = new Date(now.getTime() - (grace * 24 * 60 * 60 * 1000));
   
   // Regla 1: Activos con uso intensivo (≥5 préstamos en últimos 30 días)
   const highUsageAssets = await Asset.findAll({
     include: [
       {
         model: Loan,
         as: 'loans',
         where: {
           startDate: {
             [Op.gte]: analysisStartDate
           }
         },
         required: true
       }
     ],
     where: {
       status: {
         [Op.in]: ['available', 'loaned']
       }
     },
     group: ['Asset.id'],
     having: sequelize.literal(`COUNT("loans"."id") >= ${count}`)
   });
   
   // Regla 2: Activos sin mantenimiento por más de 90 días
   const assetsNeedingMaintenance = await Asset.findAll({
     include: [
       {
         model: Maintenance,
         as: 'maintenances',
         where: {
           executedAt: {
             [Op.lt]: lastMaintenanceDate
           }
         },
         required: false
       }
     ],
     where: {
       status: {
         [Op.in]: ['available', 'loaned']
       },
       [Op.or]: [
         // Sin mantenimientos registrados
         {
           '$maintenances.id$': null
         },
         // Último mantenimiento hace más de 90 días
         {
           '$maintenances.executedAt$': {
             [Op.lt]: lastMaintenanceDate
           }
         }
       ]
     }
   });
   
   // Combinar y deduplicar resultados
   const allSuggestions = new Map();
   
   // Procesar activos con uso intensivo
   for (const asset of highUsageAssets) {
     const loanCount = asset.loans?.length || 0;
     const lastLoan = asset.loans?.reduce((latest, loan) => 
       new Date(loan.startDate) > new Date(latest.startDate) ? loan : latest
     );
     
     allSuggestions.set(asset.id, {
       asset: {
         id: asset.id,
         code: asset.code,
         type: asset.type,
         brand: asset.brand,
         model: asset.model,
         status: asset.status
       },
       reason: 'high_usage',
       priority: 'medium',
       details: {
         recentLoans: loanCount,
         analysisPerdiod: days,
         lastLoanDate: lastLoan?.startDate
       },
       suggestedType: 'preventive',
       estimatedDate: new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000)) // En 7 días
     });
   }
   
   // Procesar activos sin mantenimiento
   for (const asset of assetsNeedingMaintenance) {
     const lastMaintenance = asset.maintenances?.reduce((latest, maintenance) => 
       new Date(maintenance.executedAt || maintenance.createdAt) > 
       new Date(latest.executedAt || latest.createdAt) ? maintenance : latest
     );
     
     const daysSinceLastMaintenance = lastMaintenance 
       ? Math.floor((now - new Date(lastMaintenance.executedAt || lastMaintenance.createdAt)) / (1000 * 60 * 60 * 24))
       : null;
     
     // Determinar prioridad basada en tiempo sin mantenimiento
     let priority = 'low';
     if (daysSinceLastMaintenance === null || daysSinceLastMaintenance > 180) {
       priority = 'high';
     } else if (daysSinceLastMaintenance > 120) {
       priority = 'medium';
     }
     
     // Si ya existe por uso intensivo, actualizar prioridad
     if (allSuggestions.has(asset.id)) {
       const existing = allSuggestions.get(asset.id);
       existing.priority = priority === 'high' ? 'high' : existing.priority;
       existing.reason = 'high_usage_and_overdue';
       existing.details.daysSinceLastMaintenance = daysSinceLastMaintenance;
       existing.details.lastMaintenanceDate = lastMaintenance?.executedAt;
     } else {
       allSuggestions.set(asset.id, {
         asset: {
           id: asset.id,
           code: asset.code,
           type: asset.type,
           brand: asset.brand,
           model: asset.model,
           status: asset.status
         },
         reason: 'overdue_maintenance',
         priority: priority,
         details: {
           daysSinceLastMaintenance: daysSinceLastMaintenance,
           lastMaintenanceDate: lastMaintenance?.executedAt,
           gracePerdiod: grace
         },
         suggestedType: 'preventive',
         estimatedDate: new Date(now.getTime() + (3 * 24 * 60 * 60 * 1000)) // En 3 días
       });
     }
   }
   
   // Convertir a array y ordenar por prioridad
   const suggestions = Array.from(allSuggestions.values()).sort((a, b) => {
     const priorityOrder = { high: 3, medium: 2, low: 1 };
     return priorityOrder[b.priority] - priorityOrder[a.priority];
   });
   
   return {
     total: suggestions.length,
     suggestions: suggestions,
     analysisDate: now,
     criteria: {
       highUsageThreshold: count,
       analysisPerdiod: days,
       maintenanceGracePeriod: grace
     }
   };
   
 } catch (error) {
   console.error('Error obteniendo sugerencias predictivas:', error);
   throw new Error('Error analizando datos para mantenimiento predictivo');
 }
};

// Crear mantenimiento automático basado en sugerencias
export const createPredictiveMaintenance = async (assetId, suggestion) => {
 try {
   const asset = await Asset.findByPk(assetId);
   if (!asset) {
     throw new Error('Activo no encontrado');
   }
   
   const maintenance = await Maintenance.create({
     assetId: assetId,
     kind: 'predictive',
     note: `Mantenimiento predictivo sugerido por: ${suggestion.reason}. ${JSON.stringify(suggestion.details)}`,
     scheduledAt: suggestion.estimatedDate,
     status: 'scheduled'
   });
   
   return maintenance;
   
 } catch (error) {
   console.error('Error creando mantenimiento predictivo:', error);
   throw error;
 }
};

// Obtener estadísticas de mantenimiento
export const getMaintenanceStats = async (days = 30) => {
 try {
   const startDate = new Date(Date.now() - (days * 24 * 60 * 60 * 1000));
   
   const stats = await Maintenance.findAll({
     attributes: [
       'kind',
       'status',
       [sequelize.fn('COUNT', sequelize.col('id')), 'count']
     ],
     where: {
       createdAt: {
         [Op.gte]: startDate
       }
     },
     group: ['kind', 'status']
   });
   
   return stats;
   
 } catch (error) {
   console.error('Error obteniendo estadísticas de mantenimiento:', error);
   throw error;
 }
};

export default {
 getPredictiveSuggestions,
 createPredictiveMaintenance,
 getMaintenanceStats
};