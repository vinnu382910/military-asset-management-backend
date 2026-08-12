import db from '../config/db.js';
import { logAudit } from '../middlewares/loggerMiddleware.js';

export const createAssignment = async (req, res) => {
  try {
    const { baseId, equipmentTypeId, quantity, assignedTo, notes } = req.body;
    const userId = req.user.id;

    if (!baseId || !equipmentTypeId || !quantity || !assignedTo || quantity <= 0) {
      return res.status(400).json({ message: 'Base ID, Equipment Type, assignedTo name, and positive quantity are required.' });
    }

    if (req.user.role === 'BASE_COMMANDER' && req.user.baseId && Number(baseId) !== Number(req.user.baseId)) {
      return res.status(403).json({ message: 'Base Commanders can only assign assets for their assigned base.' });
    }

    const query = `
      INSERT INTO assignments (base_id, equipment_type_id, quantity, assigned_to, notes, assigned_by)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *;
    `;
    const result = await db.query(query, [baseId, equipmentTypeId, quantity, assignedTo, notes || '', userId]);
    const assignment = result.rows[0];

    // Log Audit
    const details = `Assigned ${quantity} units of Equipment #${equipmentTypeId} to personnel "${assignedTo}" at Base #${baseId}`;
    await logAudit(userId, 'ASSIGNMENT', details);

    return res.status(201).json({
      message: 'Asset assigned successfully',
      assignment
    });
  } catch (err) {
    console.error('Assignment error:', err);
    return res.status(500).json({ error: err.message });
  }
};

export const getAssignments = async (req, res) => {
  try {
    let { baseId } = req.query;

    if (req.user.role === 'BASE_COMMANDER' && req.user.baseId) {
      baseId = req.user.baseId;
    }

    const query = `
      SELECT a.*, b.name as base_name, e.name as equipment_name, u.username as assigned_by_username
      FROM assignments a
      JOIN bases b ON a.base_id = b.id
      JOIN equipment_types e ON a.equipment_type_id = e.id
      LEFT JOIN users u ON a.assigned_by = u.id
      WHERE ($1::int IS NULL OR a.base_id = $1)
      ORDER BY a.created_at DESC;
    `;
    const result = await db.query(query, [baseId ? Number(baseId) : null]);
    return res.status(200).json(result.rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
