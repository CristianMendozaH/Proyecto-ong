// PATH: backend/src/services/mail.service.js
import nodemailer from 'nodemailer';

// Configurar transporter
const createTransporter = () => {
 return nodemailer.createTransporter({
   host: process.env.MAIL_HOST || 'smtp.gmail.com',
   port: parseInt(process.env.MAIL_PORT) || 587,
   secure: false, // true para puerto 465, false para otros puertos
   auth: {
     user: process.env.MAIL_USER,
     pass: process.env.MAIL_PASS
   },
   tls: {
     rejectUnauthorized: false // Para desarrollo/testing
   }
 });
};

// Función para enviar correo
export const sendMail = async ({ to, subject, html, text = null }) => {
 try {
   const transporter = createTransporter();
   
   // Verificar configuración del transporter
   await transporter.verify();
   
   const mailOptions = {
     from: {
       name: 'Sistema de Préstamos - ONG Amigos de Santa Cruz',
       address: process.env.MAIL_USER
     },
     to: to,
     subject: subject,
     html: html,
     text: text || null // Versión texto plano opcional
   };
   
   const result = await transporter.sendMail(mailOptions);
   
   console.log('📧 Email enviado exitosamente:', {
     to: to,
     subject: subject,
     messageId: result.messageId
   });
   
   return {
     success: true,
     messageId: result.messageId,
     info: result
   };
   
 } catch (error) {
   console.error('❌ Error enviando email:', error.message);
   throw new Error(`Error enviando email: ${error.message}`);
 }
};

// Función para enviar email de notificación de préstamo
export const sendLoanNotification = async ({ to, userName, assetCode, dueDate }) => {
 const html = `
   <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
     <h2 style="color: #2563eb;">Confirmación de Préstamo de Equipo</h2>
     <p>Estimado/a <strong>${userName}</strong>,</p>
     <p>Se ha registrado exitosamente el préstamo del siguiente equipo:</p>
     <div style="background-color: #f3f4f6; padding: 15px; border-radius: 5px; margin: 15px 0;">
       <p><strong>Código del Equipo:</strong> ${assetCode}</p>
       <p><strong>Fecha de Devolución:</strong> ${new Date(dueDate).toLocaleDateString('es-GT')}</p>
     </div>
     <p>Por favor, recuerde devolver el equipo en la fecha indicada y en las mismas condiciones en que lo recibió.</p>
     <p>Saludos cordiales,<br>
     <strong>ONG Amigos de Santa Cruz</strong></p>
   </div>
 `;
 
 return await sendMail({
   to,
   subject: `Confirmación de Préstamo - Equipo ${assetCode}`,
   html
 });
};

// Función para enviar recordatorio de devolución
export const sendReturnReminder = async ({ to, userName, assetCode, dueDate, daysOverdue = 0 }) => {
 const isOverdue = daysOverdue > 0;
 const subject = isOverdue 
   ? `URGENTE: Equipo ${assetCode} - Devolución Vencida` 
   : `Recordatorio: Devolución de Equipo ${assetCode}`;
 
 const html = `
   <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
     <h2 style="color: ${isOverdue ? '#dc2626' : '#f59e0b'};">
       ${isOverdue ? 'Devolución Vencida' : 'Recordatorio de Devolución'}
     </h2>
     <p>Estimado/a <strong>${userName}</strong>,</p>
     <p>${isOverdue 
       ? 'El plazo para devolver el siguiente equipo ha vencido:' 
       : 'Le recordamos que debe devolver el siguiente equipo:'}</p>
     <div style="background-color: ${isOverdue ? '#fef2f2' : '#fffbeb'}; padding: 15px; border-radius: 5px; margin: 15px 0; border-left: 4px solid ${isOverdue ? '#dc2626' : '#f59e0b'};">
       <p><strong>Código del Equipo:</strong> ${assetCode}</p>
       <p><strong>Fecha de Devolución:</strong> ${new Date(dueDate).toLocaleDateString('es-GT')}</p>
       ${isOverdue ? `<p><strong>Días de Retraso:</strong> ${daysOverdue}</p>` : ''}
     </div>
     <p>${isOverdue 
       ? 'Por favor, devuelva el equipo lo antes posible para evitar restricciones futuras.' 
       : 'Por favor, devuelva el equipo en la fecha indicada.'}</p>
     <p>Saludos cordiales,<br>
     <strong>ONG Amigos de Santa Cruz</strong></p>
   </div>
 `;
 
 return await sendMail({
   to,
   subject,
   html
 });
};

// Función para enviar notificación de mantenimiento
export const sendMaintenanceNotification = async ({ to, assetCode, maintenanceType, scheduledDate }) => {
 const html = `
   <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
     <h2 style="color: #059669;">Notificación de Mantenimiento</h2>
     <p>Se ha programado un mantenimiento para el siguiente equipo:</p>
     <div style="background-color: #f0fdf4; padding: 15px; border-radius: 5px; margin: 15px 0;">
       <p><strong>Código del Equipo:</strong> ${assetCode}</p>
       <p><strong>Tipo de Mantenimiento:</strong> ${maintenanceType}</p>
       <p><strong>Fecha Programada:</strong> ${new Date(scheduledDate).toLocaleDateString('es-GT')}</p>
     </div>
     <p>Saludos cordiales,<br>
     <strong>ONG Amigos de Santa Cruz</strong></p>
   </div>
 `;
 
 return await sendMail({
   to,
   subject: `Mantenimiento Programado - Equipo ${assetCode}`,
   html
 });
};

export default {
 sendMail,
 sendLoanNotification,
 sendReturnReminder,
 sendMaintenanceNotification
};