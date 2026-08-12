import db from '../config/db.js';

export const createTransfer = async (req, res) => {
  const client = await db.getClient();
  try {
    const { sourceBaseId, destinationBaseId, equipmentTypeId, quantity } = req.body;
    const userId = req.user.id;

    if (!sourceBaseId || !destinationBaseId || !equipmentTypeId || !quantity || quantity <= 0) {
      return res.status(400).json({ message: 'Source Base, Destination Base, Equipment Type, and positive quantity are required.' });
    }

    if (Number(sourceBaseId) === Number(destinationBaseId)) {
      return res.status(400).json({ message: 'Source and Destination base must be different.' });
    }

    // Role base scope restriction
    if (req.user.role === 'BASE_COMMANDER' && req.user.baseId && Number(sourceBaseId) !== Number(req.user.baseId)) {
      return res.status(403).json({ message: 'Base Commanders can only initiate transfers from their assigned base.' });
    }

    await client.query('BEGIN'); // Start Transaction

    // 1. Insert Transfer Record
    const transferQuery = `
      INSERT INTO transfers (source_base_id, destination_base_id, equipment_type_id, quantity, initiated_by)
      VALUES ($1, $2, $3, $4, $5) RETURNING id;
    `;
    const transferRes = await client.query(transferQuery, [
      sourceBaseId, destinationBaseId, equipmentTypeId, quantity, userId
    ]);

    // 2. Log Action in Audit Table
    const details = `Transferred ${quantity} units (Equipment ID: ${equipmentTypeId}) from Base #${sourceBaseId} to Base #${destinationBaseId}`;
    const auditQuery = `
      INSERT INTO audit_logs (user_id, action, details)
      VALUES ($1, 'TRANSFER', $2);
    `;
    await client.query(auditQuery, [userId, details]);

    await client.query('COMMIT'); // Commit Transaction

    return res.status(201).json({
      message: 'Transfer completed successfully',
      transferId: transferRes.rows[0].id
    });
  } catch (error) {
    await client.query('ROLLBACK'); // Rollback on failure
    console.error('Transfer transaction failed:', error);
    return res.status(500).json({ error: 'Transfer failed: ' + error.message });
  } finally {
    if (client.release) client.release();
  }
};

export const getTransfers = async (req, res) => {
  try {
    let { baseId } = req.query;

    if (req.user.role === 'BASE_COMMANDER' && req.user.baseId) {
      baseId = req.user.baseId;
    }

    const query = `
      SELECT t.*, 
             sb.name as source_base_name, 
             db.name as destination_base_name, 
             e.name as equipment_name,
             u.username as initiated_by_username
      FROM transfers t
      JOIN bases sb ON t.source_base_id = sb.id
      JOIN bases db ON t.destination_base_id = db.id
      JOIN equipment_types e ON t.equipment_type_id = e.id
      LEFT JOIN users u ON t.initiated_by = u.id
      WHERE ($1::int IS NULL OR t.source_base_id = $1 OR t.destination_base_id = $1)
      ORDER BY t.timestamp DESC;
    `;
    const result = await db.query(query, [baseId ? Number(baseId) : null]);
    return res.status(200).json(result.rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
