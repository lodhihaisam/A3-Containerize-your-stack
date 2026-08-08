import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../data');

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/servio';

export const pool = new Pool({
  connectionString,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle postgres client', err);
});

const SCHEMA_COLUMNS = {
  users: [
    'id', 'name', 'email', 'phone', 'password', 'role',
    'profilePic', 'walletBalance', 'resetOtp', 'resetOtpExpires',
    'createdAt', 'updatedAt'
  ],
  providers: [
    'id', 'userId', 'serviceType', 'isAvailable', 'location',
    'rating', 'totalJobs', 'experience', 'xp', 'level',
    'badge', 'reviews', 'lastActive', 'createdAt', 'updatedAt'
  ],
  requests: [
    'id', 'customerId', 'serviceType', 'description', 'status',
    'customerLocation', 'providerId', 'image', 'messages', 'bids',
    'createdAt', 'updatedAt'
  ],
  transactions: [
    'id', 'userId', 'type', 'amount', 'description', 'date',
    'createdAt', 'updatedAt'
  ]
};

const mapColumn = (key) => {
  const camelCaseColumns = [
    'userId', 'profilePic', 'walletBalance', 'resetOtp', 'resetOtpExpires',
    'createdAt', 'updatedAt', 'serviceType', 'isAvailable', 'totalJobs',
    'lastActive', 'customerId', 'customerLocation', 'providerId'
  ];
  return camelCaseColumns.includes(key) ? `"${key}"` : key;
};

class PostgresCollection {
  constructor(tableName) {
    this.tableName = tableName;
  }

  parseRow(row) {
    if (!row) return null;
    const parsed = { ...row };

    if (parsed.walletBalance !== undefined && parsed.walletBalance !== null) {
      parsed.walletBalance = Number(parsed.walletBalance);
    }
    if (parsed.rating !== undefined && parsed.rating !== null) {
      parsed.rating = Number(parsed.rating);
    }
    if (parsed.amount !== undefined && parsed.amount !== null) {
      parsed.amount = Number(parsed.amount);
    }
    if (parsed.resetOtpExpires !== undefined && parsed.resetOtpExpires !== null) {
      parsed.resetOtpExpires = Number(parsed.resetOtpExpires);
    }

    const jsonFields = ['location', 'customerLocation', 'reviews', 'messages', 'bids'];
    jsonFields.forEach(field => {
      if (parsed[field] !== undefined && parsed[field] !== null) {
        if (typeof parsed[field] === 'string') {
          try {
            parsed[field] = JSON.parse(parsed[field]);
          } catch (e) {
            console.error(`Error parsing JSON for field ${field} on table ${this.tableName}:`, e);
          }
        }
      }
    });
    return parsed;
  }

  async find(query = {}) {
    let sql = `SELECT * FROM ${this.tableName}`;
    const whereClauses = [];
    const values = [];
    let paramIndex = 1;
    let nearFilter = null;

    for (const key in query) {
      if (key === 'location' && query.location && query.location.$near) {
        nearFilter = query.location.$near;
        continue;
      }

      if (!SCHEMA_COLUMNS[this.tableName].includes(key)) {
        continue;
      }

      const val = query[key];

      if (key === 'serviceType' && this.tableName === 'providers') {
        whereClauses.push(`$${paramIndex} = ANY("serviceType")`);
        values.push(val);
        paramIndex++;
      } else {
        whereClauses.push(`${mapColumn(key)} = $${paramIndex}`);
        values.push(val);
        paramIndex++;
      }
    }

    if (whereClauses.length > 0) {
      sql += ` WHERE ${whereClauses.join(' AND ')}`;
    }

    const res = await pool.query(sql, values);
    let rows = res.rows.map(r => this.parseRow(r));

    if (nearFilter) {
      const [targetLng, targetLat] = nearFilter.$geometry.coordinates;
      const maxDistance = nearFilter.$maxDistance || 5000;

      rows = rows.filter(item => {
        const itemCoords = item.location?.coordinates;
        if (!itemCoords || itemCoords.length !== 2) return false;

        const [itemLng, itemLat] = itemCoords;
        const distance = getDistance(targetLat, targetLng, itemLat, itemLng);
        item.distance = distance;
        return distance <= maxDistance;
      });
    }

    return rows;
  }

  async findOne(query = {}) {
    const results = await this.find(query);
    return results[0] || null;
  }

  async findById(id) {
    return this.findOne({ id });
  }

  async create(doc) {
    const id = doc.id || Math.random().toString(36).substr(2, 9);
    const createdAt = new Date().toISOString();
    const updatedAt = createdAt;
    const fullDoc = { id, createdAt, updatedAt, ...doc };

    const keys = Object.keys(fullDoc).filter(k => SCHEMA_COLUMNS[this.tableName].includes(k));
    const columns = keys.map(mapColumn).join(', ');
    const placeholders = keys.map((_, i) => `$${i + 1}`).join(', ');
    const values = keys.map(k => {
      let val = fullDoc[k];
      if (k === 'serviceType' && this.tableName === 'providers' && Array.isArray(val)) {
        return val;
      }
      if (typeof val === 'object' && val !== null) {
        return JSON.stringify(val);
      }
      return val;
    });

    const query = `INSERT INTO ${this.tableName} (${columns}) VALUES (${placeholders}) RETURNING *`;
    const res = await pool.query(query, values);
    return this.parseRow(res.rows[0]);
  }

  async findByIdAndUpdate(id, updates) {
    const updatedAt = new Date().toISOString();
    const fullUpdates = { ...updates, updatedAt };
    const keys = Object.keys(fullUpdates).filter(k => SCHEMA_COLUMNS[this.tableName].includes(k) && k !== 'id');

    if (keys.length === 0) {
      return this.findById(id);
    }

    const setClause = keys.map((k, i) => `${mapColumn(k)} = $${i + 2}`).join(', ');
    const values = keys.map(k => {
      let val = fullUpdates[k];
      if (k === 'serviceType' && this.tableName === 'providers' && Array.isArray(val)) {
        return val;
      }
      if (typeof val === 'object' && val !== null) {
        return JSON.stringify(val);
      }
      return val;
    });

    const query = `UPDATE ${this.tableName} SET ${setClause} WHERE id = $1 RETURNING *`;
    const res = await pool.query(query, [id, ...values]);
    if (res.rows.length === 0) return null;
    return this.parseRow(res.rows[0]);
  }

  async delete(id) {
    const query = `DELETE FROM ${this.tableName} WHERE id = $1`;
    const res = await pool.query(query, [id]);
    return res.rowCount > 0;
  }
}

function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) *
      Math.cos(phi2) *
      Math.sin(deltaLambda / 2) *
      Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export const db = {
  users: new PostgresCollection('users'),
  providers: new PostgresCollection('providers'),
  requests: new PostgresCollection('requests'),
  transactions: new PostgresCollection('transactions'),
};

async function seedIfEmpty() {
  const usersCount = await pool.query('SELECT COUNT(*) FROM users');
  if (parseInt(usersCount.rows[0].count, 10) === 0) {
    console.log('🌱 Database is empty. Seeding initial data from JSON...');

    // 1. Seed Users
    const usersPath = path.join(DATA_DIR, 'users.json');
    if (fs.existsSync(usersPath)) {
      const users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
      for (const u of users) {
        await db.users.create(u);
      }
      console.log(`Seeded ${users.length} users.`);
    }

    // 2. Seed Providers
    const providersPath = path.join(DATA_DIR, 'providers.json');
    if (fs.existsSync(providersPath)) {
      const providers = JSON.parse(fs.readFileSync(providersPath, 'utf8'));
      for (const p of providers) {
        await db.providers.create(p);
      }
      console.log(`Seeded ${providers.length} providers.`);
    }

    // 3. Seed Requests
    const requestsPath = path.join(DATA_DIR, 'requests.json');
    if (fs.existsSync(requestsPath)) {
      const requests = JSON.parse(fs.readFileSync(requestsPath, 'utf8'));
      for (const r of requests) {
        await db.requests.create(r);
      }
      console.log(`Seeded ${requests.length} requests.`);
    }

    // 4. Seed Transactions
    const transactionsPath = path.join(DATA_DIR, 'transactions.json');
    if (fs.existsSync(transactionsPath)) {
      const transactions = JSON.parse(fs.readFileSync(transactionsPath, 'utf8'));
      for (const t of transactions) {
        await db.transactions.create(t);
      }
      console.log(`Seeded ${transactions.length} transactions.`);
    }
  } else {
    console.log('✅ Database already contains data. Skipping seeding.');
  }
}

export async function initDb() {
  console.log('🔌 Connecting to PostgreSQL...');
  const client = await pool.connect();
  try {
    console.log('⚙️ Initializing DB schema from schema.sql...');
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await client.query(schemaSql);
    console.log('✅ Schema initialized successfully.');
    await seedIfEmpty();
  } catch (err) {
    console.error('❌ Error initializing database:', err);
    throw err;
  } finally {
    client.release();
  }
}
