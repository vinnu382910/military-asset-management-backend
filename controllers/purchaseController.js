import db from '../config/db.js';
import { logAudit } from '../middlewares/loggerMiddleware.js';

export const createPurchase = async (req, res) => {
  try {
    const { baseId, equipmentTypeId, quantity, unitCost, vendor } = req.body;
    const userId = req.user.id;

    if (!baseId || !equipmentTypeId || !quantity || quantity <= 0) {
      return res.status(400).json({ message: 'Base ID, Equipment Type ID, and positive quantity are required.' });
    }

    // Base Commander restriction check
    if (req.user.role === 'BASE_COMMANDER' && req.user.baseId && Number(baseId) !== Number(req.user.baseId)) {
      return res.status(403).json({ message: 'Base Commanders can only purchase items for their assigned base.' });
    }

    const query = `
      INSERT INTO purchases (base_id, equipment_type_id, quantity, unit_cost, vendor)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;
    const result = await db.query(query, [baseId, equipmentTypeId, quantity, unitCost || 0, vendor || 'Direct Procurement']);
    const purchase = result.rows[0];

    // Log in Audit Trail
    const details = `Purchased ${quantity} units (Equipment ID: ${equipmentTypeId}) for Base #${baseId} from ${vendor || 'Vendor'}`;
    await logAudit(userId, 'PURCHASE', details);

    return res.status(201).json({
      message: 'Purchase recorded successfully',
      purchase
    });
  } catch (err) {
    console.error('Create purchase error:', err);
    return res.status(500).json({ error: err.message });
  }
};

export const getPurchases = async (req, res) => {
  try {
    let { baseId } = req.query;

    if (req.user.role === 'BASE_COMMANDER' && req.user.baseId) {
      baseId = req.user.baseId;
    }

    const query = `
      SELECT p.*, b.name as base_name, e.name as equipment_name, e.category
      FROM purchases p
      JOIN bases b ON p.base_id = b.id
      JOIN equipment_types e ON p.equipment_type_id = e.id
      WHERE ($1::int IS NULL OR p.base_id = $1)
      ORDER BY p.created_at DESC;
    `;
    const result = await db.query(query, [baseId ? Number(baseId) : null]);
    return res.status(200).json(result.rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
