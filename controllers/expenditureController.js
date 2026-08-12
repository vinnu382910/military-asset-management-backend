import db from '../config/db.js';
import { logAudit } from '../middlewares/loggerMiddleware.js';

export const createExpenditure = async (req, res) => {
  try {
    const { baseId, equipmentTypeId, quantity, reason } = req.body;
    const userId = req.user.id;

    if (!baseId || !equipmentTypeId || !quantity || !reason || quantity <= 0) {
      return res.status(400).json({ message: 'Base ID, Equipment Type, reason description, and positive quantity are required.' });
    }

    if (req.user.role === 'BASE_COMMANDER' && req.user.baseId && Number(baseId) !== Number(req.user.baseId)) {
      return res.status(403).json({ message: 'Base Commanders can only log expenditures for their assigned base.' });
    }

    const query = `
      INSERT INTO expenditures (base_id, equipment_type_id, quantity, reason, logged_by)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
    const result = await db.query(query, [baseId, equipmentTypeId, quantity, reason, userId]);
    const expenditure = result.rows[0];

    // Log Audit
    const details = `Marked ${quantity} units of Equipment #${equipmentTypeId} as EXPENDED at Base #${baseId}. Reason: ${reason}`;
    await logAudit(userId, 'EXPENDITURE', details);

    return res.status(201).json({
      message: 'Expenditure logged successfully',
      expenditure
    });
  } catch (err) {
    console.error('Expenditure error:', err);
    return res.status(500).json({ error: err.message });
  }
};

export const getExpenditures = async (req, res) => {
  try {
    let { baseId } = req.query;

    if (req.user.role === 'BASE_COMMANDER' && req.user.baseId) {
      baseId = req.user.baseId;
    }

    const query = `
      SELECT ex.*, b.name as base_name, e.name as equipment_name, u.username as logged_by_username
      FROM expenditures ex
      JOIN bases b ON ex.base_id = b.id
      JOIN equipment_types e ON ex.equipment_type_id = e.id
      LEFT JOIN users u ON ex.logged_by = u.id
      WHERE ($1::int IS NULL OR ex.base_id = $1)
      ORDER BY ex.created_at DESC;
    `;
    const result = await db.query(query, [baseId ? Number(baseId) : null]);
    return res.status(200).json(result.rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
