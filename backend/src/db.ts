import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://evuser:evpassword@localhost:5432/evdb',
});

export const query = (text: string, params?: any[]) => pool.query(text, params);

export default pool;
