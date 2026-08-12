import db from '../config/db.js';

export const getAuditLogs = async (req, res) => {
  try {
    let query = `
      SELECT l.id, l.user_id, l.action, l.details, l.created_at, u.username, u.role, u.base_id
      FROM audit_logs l
      LEFT JOIN users u ON l.user_id = u.id
    `;
    const params = [];

    // Base Commander audit scoping
    if (req.user.role === 'BASE_COMMANDER') {
      query += ` WHERE u.base_id = $1 OR l.details LIKE $2`;
      params.push(req.user.baseId, `%Base #${req.user.baseId}%`);
    }

    query += ` ORDER BY l.created_at DESC LIMIT 100;`;

    const result = await db.query(query, params);
    return res.status(200).json(result.rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
