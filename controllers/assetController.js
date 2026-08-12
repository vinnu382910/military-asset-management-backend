import db from '../config/db.js';

export const getDashboardMetrics = async (req, res) => {
  try {
    let { baseId, equipmentTypeId, startDate, endDate } = req.query;

    // Enforce base scoping for Base Commander
    if (req.user && req.user.role === 'BASE_COMMANDER' && req.user.baseId) {
      baseId = req.user.baseId;
    }

    const bId = baseId ? parseInt(baseId, 10) : null;
    const eqId = equipmentTypeId ? parseInt(equipmentTypeId, 10) : null;
    const sDate = startDate ? new Date(startDate).toISOString() : null;
    const eDate = endDate ? new Date(endDate + 'T23:59:59').toISOString() : null;

    const query = `
      WITH purchase_summary AS (
        SELECT COALESCE(SUM(quantity), 0) AS total_purchases
        FROM purchases
        WHERE ($1::int IS NULL OR base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at >= $3::timestamp)
          AND ($4::timestamp IS NULL OR created_at <= $4::timestamp)
      ),
      transfer_in_summary AS (
        SELECT COALESCE(SUM(quantity), 0) AS total_transfer_in
        FROM transfers
        WHERE ($1::int IS NULL OR destination_base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR timestamp >= $3::timestamp)
          AND ($4::timestamp IS NULL OR timestamp <= $4::timestamp)
      ),
      transfer_out_summary AS (
        SELECT COALESCE(SUM(quantity), 0) AS total_transfer_out
        FROM transfers
        WHERE ($1::int IS NULL OR source_base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR timestamp >= $3::timestamp)
          AND ($4::timestamp IS NULL OR timestamp <= $4::timestamp)
      ),
      assignment_summary AS (
        SELECT COALESCE(SUM(quantity), 0) AS total_assigned
        FROM assignments
        WHERE ($1::int IS NULL OR base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at >= $3::timestamp)
          AND ($4::timestamp IS NULL OR created_at <= $4::timestamp)
      ),
      expenditure_summary AS (
        SELECT COALESCE(SUM(quantity), 0) AS total_expended
        FROM expenditures
        WHERE ($1::int IS NULL OR base_id = $1)
          AND ($2::int IS NULL OR equipment_type_id = $2)
          AND ($3::timestamp IS NULL OR created_at >= $3::timestamp)
          AND ($4::timestamp IS NULL OR created_at <= $4::timestamp)
      )
      SELECT
        0 AS opening_balance,
        p.total_purchases,
        ti.total_transfer_in,
        to_sum.total_transfer_out,
        (p.total_purchases + ti.total_transfer_in - to_sum.total_transfer_out) AS net_movement,
        a.total_assigned,
        e.total_expended,
        (0 + (p.total_purchases + ti.total_transfer_in - to_sum.total_transfer_out) - a.total_assigned - e.total_expended) AS closing_balance
      FROM purchase_summary p, transfer_in_summary ti, transfer_out_summary to_sum, assignment_summary a, expenditure_summary e;
    `;

    const result = await db.query(query, [bId, eqId, sDate, eDate]);
    const metrics = result.rows[0] || {};

    return res.status(200).json({
      openingBalance: Number(metrics.opening_balance || 0),
      purchases: Number(metrics.total_purchases || 0),
      transfersIn: Number(metrics.total_transfer_in || 0),
      transfersOut: Number(metrics.total_transfer_out || 0),
      netMovement: Number(metrics.net_movement || 0),
      assigned: Number(metrics.total_assigned || 0),
      expended: Number(metrics.total_expended || 0),
      closingBalance: Number(metrics.closing_balance || 0)
    });
  } catch (err) {
    console.error('Metrics calculation error:', err);
    return res.status(500).json({ error: err.message });
  }
};

export const getBases = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM bases ORDER BY id ASC');
    return res.status(200).json(result.rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

export const getEquipmentTypes = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM equipment_types ORDER BY category, name ASC');
    return res.status(200).json(result.rows);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
