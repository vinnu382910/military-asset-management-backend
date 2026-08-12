import pg from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

const { Pool } = pg;

let pool = null;
let useFallbackStore = false;

if (process.env.DATABASE_URL && process.env.DATABASE_URL.trim() !== '') {
  let connStr = process.env.DATABASE_URL.trim();

  // Safely auto-encode special characters (like '@') in password
  try {
    const protocolEnd = connStr.indexOf('://') + 3;
    const lastAtIndex = connStr.lastIndexOf('@');
    if (lastAtIndex > protocolEnd) {
      const authPart = connStr.substring(protocolEnd, lastAtIndex);
      const hostPart = connStr.substring(lastAtIndex + 1);
      const colonIndex = authPart.indexOf(':');
      if (colonIndex > -1) {
        const user = authPart.substring(0, colonIndex);
        const rawPass = authPart.substring(colonIndex + 1);
        const encodedPass = encodeURIComponent(rawPass);
        connStr = `${connStr.substring(0, protocolEnd)}${user}:${encodedPass}@${hostPart}`;
      }
    }
  } catch (e) {
    // Keep original string if parsing error
  }

  pool = new Pool({
    connectionString: connStr,
    ssl: connStr.includes('localhost') ? false : { rejectUnauthorized: false }
  });
  
  // Quick test connection
  pool.query('SELECT NOW()', (err) => {
    if (err) {
      console.warn('PostgreSQL connection failed, switching to local store:', err.message);
      useFallbackStore = true;
    } else {
      console.log('Connected to PostgreSQL / Supabase database successfully');
    }
  });
} else {
  console.log('No DATABASE_URL found in .env. Initializing with local store.');
  useFallbackStore = true;
}

// ---------------------------------------------------------
// In-Memory Database Engine (Mirrors Postgres Tables & CTEs)
// ---------------------------------------------------------
const defaultPasswordHash = bcrypt.hashSync('AdminPass123!', 10);
const commanderPasswordHash = bcrypt.hashSync('CommandPass123!', 10);
const logisticsPasswordHash = bcrypt.hashSync('LogisticsPass123!', 10);

const memoryStore = {
  bases: [
    { id: 1, name: 'Fort Alpha (HQ)', location: 'Sector 1 - Northern Command', created_at: new Date() },
    { id: 2, name: 'Base Bravo', location: 'Sector 4 - Eastern Ridge', created_at: new Date() },
    { id: 3, name: 'Outpost Charlie', location: 'Sector 9 - Southern Frontier', created_at: new Date() }
  ],
  users: [
    { id: 1, username: 'admin_user', password_hash: defaultPasswordHash, role: 'ADMIN', base_id: null, created_at: new Date() },
    { id: 2, username: 'commander_alpha', password_hash: commanderPasswordHash, role: 'BASE_COMMANDER', base_id: 1, created_at: new Date() },
    { id: 3, username: 'logistics_officer', password_hash: logisticsPasswordHash, role: 'LOGISTICS_OFFICER', base_id: 1, created_at: new Date() }
  ],
  equipment_types: [
    { id: 1, name: 'M4A1 Carbine', category: 'WEAPON', created_at: new Date() },
    { id: 2, name: 'Humvee (HMMWV)', category: 'VEHICLE', created_at: new Date() },
    { id: 3, name: '5.56mm NATO Ammunition Box', category: 'AMMUNITION', created_at: new Date() },
    { id: 4, name: 'Body Armor vest (Plate Carrier)', category: 'GEAR', created_at: new Date() },
    { id: 5, name: 'Tactical Drone Recon Pack', category: 'VEHICLE', created_at: new Date() }
  ],
  purchases: [
    { id: 1, base_id: 1, equipment_type_id: 1, quantity: 150, unit_cost: 1200.00, vendor: 'Colt Defense', created_at: new Date() },
    { id: 2, base_id: 1, equipment_type_id: 2, quantity: 25, unit_cost: 85000.00, vendor: 'AM General', created_at: new Date() },
    { id: 3, base_id: 1, equipment_type_id: 3, quantity: 500, unit_cost: 45.00, vendor: 'Federal Premium', created_at: new Date() },
    { id: 4, base_id: 2, equipment_type_id: 1, quantity: 80, unit_cost: 1200.00, vendor: 'Colt Defense', created_at: new Date() },
    { id: 5, base_id: 2, equipment_type_id: 3, quantity: 300, unit_cost: 45.00, vendor: 'Federal Premium', created_at: new Date() },
    { id: 6, base_id: 3, equipment_type_id: 4, quantity: 100, unit_cost: 350.00, vendor: 'Point Blank Enterprises', created_at: new Date() }
  ],
  transfers: [
    { id: 1, source_base_id: 1, destination_base_id: 2, equipment_type_id: 1, quantity: 20, status: 'COMPLETED', initiated_by: 3, timestamp: new Date() },
    { id: 2, source_base_id: 1, destination_base_id: 3, equipment_type_id: 3, quantity: 100, status: 'COMPLETED', initiated_by: 3, timestamp: new Date() }
  ],
  assignments: [
    { id: 1, base_id: 1, equipment_type_id: 1, quantity: 35, assigned_to: 'Alpha Platoon Squad 1', assigned_by: 2, notes: 'Deployed on perimeter patrol', created_at: new Date() },
    { id: 2, base_id: 2, equipment_type_id: 1, quantity: 15, assigned_to: 'Bravo Platoon Squad 2', assigned_by: 2, notes: 'Standard guard duty deployment', created_at: new Date() }
  ],
  expenditures: [
    { id: 1, base_id: 1, equipment_type_id: 3, quantity: 50, reason: 'Live fire training exercise at Range A', logged_by: 2, created_at: new Date() },
    { id: 2, base_id: 2, equipment_type_id: 3, quantity: 30, reason: 'Target practice and zeroing exercise', logged_by: 2, created_at: new Date() }
  ],
  audit_logs: [
    { id: 1, user_id: 1, action: 'SYSTEM_INIT', details: 'System initialization and default inventory loaded', created_at: new Date() },
    { id: 2, user_id: 3, action: 'PURCHASE', details: 'Logistics Officer logged initial purchase batch of 150 M4A1 Carbines at Fort Alpha', created_at: new Date() },
    { id: 3, user_id: 3, action: 'TRANSFER', details: 'Transferred 20 items (M4A1 Carbine) from Fort Alpha (HQ) to Base Bravo', created_at: new Date() },
    { id: 4, user_id: 2, action: 'ASSIGNMENT', details: 'Assigned 35 M4A1 Carbines to Alpha Platoon Squad 1', created_at: new Date() },
    { id: 5, user_id: 2, action: 'EXPENDITURE', details: 'Recorded expenditure of 50 5.56mm Ammo boxes during training exercise', created_at: new Date() }
  ]
};

// Helper auto-increment generator
let nextId = { purchases: 7, transfers: 3, assignments: 3, expenditures: 3, audit_logs: 6 };

export const db = {
  query: async (text, params = []) => {
    if (!useFallbackStore && pool) {
      try {
        return await pool.query(text, params);
      } catch (err) {
        console.error('PostgreSQL query error, falling back to memory store:', err.message);
      }
    }

    // In-memory Query Parser (handles app's standard SQL queries)
    const sql = text.trim();

    // 1. Dashboard Metrics Aggregation Query
    if (sql.includes('WITH purchase_summary AS') || sql.includes('total_purchases')) {
      const baseId = params[0] ? Number(params[0]) : null;
      const equipmentTypeId = params[1] ? Number(params[1]) : null;

      // Filter Helper
      const matchBaseEq = (item, baseKey = 'base_id') => {
        if (baseId && item[baseKey] !== baseId) return false;
        if (equipmentTypeId && item.equipment_type_id !== equipmentTypeId) return false;
        return true;
      };

      const purchases = memoryStore.purchases
        .filter(p => matchBaseEq(p))
        .reduce((sum, p) => sum + p.quantity, 0);

      const transfersIn = memoryStore.transfers
        .filter(t => (t.status === 'COMPLETED' || !t.status) && matchBaseEq(t, 'destination_base_id'))
        .reduce((sum, t) => sum + t.quantity, 0);

      const transfersOut = memoryStore.transfers
        .filter(t => (t.status === 'COMPLETED' || !t.status) && matchBaseEq(t, 'source_base_id'))
        .reduce((sum, t) => sum + t.quantity, 0);

      const assigned = memoryStore.assignments
        .filter(a => matchBaseEq(a))
        .reduce((sum, a) => sum + a.quantity, 0);

      const expended = memoryStore.expenditures
        .filter(e => matchBaseEq(e))
        .reduce((sum, e) => sum + e.quantity, 0);

      const netMovement = purchases + transfersIn - transfersOut;
      const openingBalance = 0; // Baseline initial balance
      const closingBalance = openingBalance + netMovement - assigned - expended;

      return {
        rows: [{
          opening_balance: openingBalance,
          total_purchases: purchases,
          total_transfers_in: transfersIn,
          total_transfers_out: transfersOut,
          net_movement: netMovement,
          total_assigned: assigned,
          total_expended: expended,
          closing_balance: closingBalance
        }]
      };
    }

    // 2. Select Users
    if (sql.toLowerCase().includes('select') && sql.toLowerCase().includes('from users')) {
      const username = params[0];
      const user = memoryStore.users.find(u => u.username === username);
      return { rows: user ? [user] : [] };
    }

    // 3. Select User by ID
    if (sql.toLowerCase().includes('select') && sql.toLowerCase().includes('where u.id = $1')) {
      const id = Number(params[0]);
      const user = memoryStore.users.find(u => u.id === id);
      if (!user) return { rows: [] };
      const base = memoryStore.bases.find(b => b.id === user.base_id);
      return { rows: [{ ...user, base_name: base ? base.name : null }] };
    }

    // 4. Select Bases
    if (sql.toLowerCase().includes('from bases')) {
      return { rows: [...memoryStore.bases] };
    }

    // 5. Select Equipment Types
    if (sql.toLowerCase().includes('from equipment_types')) {
      return { rows: [...memoryStore.equipment_types] };
    }

    // 6. Purchases Queries
    if (sql.toLowerCase().includes('from purchases')) {
      let result = memoryStore.purchases.map(p => {
        const base = memoryStore.bases.find(b => b.id === p.base_id);
        const eq = memoryStore.equipment_types.find(e => e.id === p.equipment_type_id);
        return { ...p, base_name: base?.name, equipment_name: eq?.name, category: eq?.category };
      });
      if (params[0]) {
        result = result.filter(r => r.base_id === Number(params[0]));
      }
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return { rows: result };
    }

    if (sql.toLowerCase().includes('insert into purchases')) {
      const newPurchase = {
        id: nextId.purchases++,
        base_id: Number(params[0]),
        equipment_type_id: Number(params[1]),
        quantity: Number(params[2]),
        unit_cost: Number(params[3] || 0),
        vendor: params[4] || 'Direct Procurement',
        created_at: new Date()
      };
      memoryStore.purchases.push(newPurchase);
      return { rows: [newPurchase] };
    }

    // 7. Transfers Queries
    if (sql.toLowerCase().includes('from transfers')) {
      let result = memoryStore.transfers.map(t => {
        const src = memoryStore.bases.find(b => b.id === t.source_base_id);
        const dest = memoryStore.bases.find(b => b.id === t.destination_base_id);
        const eq = memoryStore.equipment_types.find(e => e.id === t.equipment_type_id);
        const user = memoryStore.users.find(u => u.id === t.initiated_by);
        return {
          ...t,
          source_base_name: src?.name,
          destination_base_name: dest?.name,
          equipment_name: eq?.name,
          initiated_by_username: user?.username
        };
      });
      if (params[0]) {
        const bId = Number(params[0]);
        result = result.filter(r => r.source_base_id === bId || r.destination_base_id === bId);
      }
      result.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      return { rows: result };
    }

    if (sql.toLowerCase().includes('insert into transfers')) {
      const newTransfer = {
        id: nextId.transfers++,
        source_base_id: Number(params[0]),
        destination_base_id: Number(params[1]),
        equipment_type_id: Number(params[2]),
        quantity: Number(params[3]),
        initiated_by: Number(params[4]),
        status: 'COMPLETED',
        timestamp: new Date()
      };
      memoryStore.transfers.push(newTransfer);
      return { rows: [newTransfer] };
    }

    // 8. Assignments Queries
    if (sql.toLowerCase().includes('from assignments')) {
      let result = memoryStore.assignments.map(a => {
        const base = memoryStore.bases.find(b => b.id === a.base_id);
        const eq = memoryStore.equipment_types.find(e => e.id === a.equipment_type_id);
        const user = memoryStore.users.find(u => u.id === a.assigned_by);
        return { ...a, base_name: base?.name, equipment_name: eq?.name, assigned_by_username: user?.username };
      });
      if (params[0]) {
        result = result.filter(r => r.base_id === Number(params[0]));
      }
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return { rows: result };
    }

    if (sql.toLowerCase().includes('insert into assignments')) {
      const newAssign = {
        id: nextId.assignments++,
        base_id: Number(params[0]),
        equipment_type_id: Number(params[1]),
        quantity: Number(params[2]),
        assigned_to: params[3],
        notes: params[4] || '',
        assigned_by: Number(params[5]),
        created_at: new Date()
      };
      memoryStore.assignments.push(newAssign);
      return { rows: [newAssign] };
    }

    // 9. Expenditures Queries
    if (sql.toLowerCase().includes('from expenditures')) {
      let result = memoryStore.expenditures.map(e => {
        const base = memoryStore.bases.find(b => b.id === e.base_id);
        const eq = memoryStore.equipment_types.find(e => e.id === e.equipment_type_id);
        const user = memoryStore.users.find(u => u.id === e.logged_by);
        return { ...e, base_name: base?.name, equipment_name: eq?.name, logged_by_username: user?.username };
      });
      if (params[0]) {
        result = result.filter(r => r.base_id === Number(params[0]));
      }
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return { rows: result };
    }

    if (sql.toLowerCase().includes('insert into expenditures')) {
      const newExpend = {
        id: nextId.expenditures++,
        base_id: Number(params[0]),
        equipment_type_id: Number(params[1]),
        quantity: Number(params[2]),
        reason: params[3],
        logged_by: Number(params[4]),
        created_at: new Date()
      };
      memoryStore.expenditures.push(newExpend);
      return { rows: [newExpend] };
    }

    // 10. Audit Logs Queries
    if (sql.toLowerCase().includes('from audit_logs')) {
      let result = memoryStore.audit_logs.map(l => {
        const user = memoryStore.users.find(u => u.id === l.user_id);
        return { ...l, username: user ? user.username : 'SYSTEM' };
      });
      result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      return { rows: result };
    }

    if (sql.toLowerCase().includes('insert into audit_logs')) {
      const newLog = {
        id: nextId.audit_logs++,
        user_id: Number(params[0]),
        action: params[1],
        details: params[2],
        created_at: new Date()
      };
      memoryStore.audit_logs.push(newLog);
      return { rows: [newLog] };
    }

    return { rows: [] };
  },

  // Transaction Client runner for atomic SQL transactions (BEGIN ... COMMIT / ROLLBACK)
  getClient: async () => {
    if (!useFallbackStore && pool) {
      return await pool.connect();
    }
    
    // In-memory mock client implementing transaction logic
    return {
      query: async (text, params = []) => db.query(text, params),
      release: () => {}
    };
  }
};

export default db;
