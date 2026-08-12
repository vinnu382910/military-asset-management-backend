import db from '../config/db.js';

export const logAudit = async (userId, action, details) => {
  try {
    const query = `
      INSERT INTO audit_logs (user_id, action, details)
      VALUES ($1, $2, $3) RETURNING id;
    `;
    await db.query(query, [userId, action, details]);
  } catch (err) {
    console.error('Failed to log audit event:', err.message);
  }
};
