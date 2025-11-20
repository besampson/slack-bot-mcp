import pg from 'pg';
import bcrypt from 'bcrypt';

const { Pool } = pg;

export interface User {
  id: number;
  username: string;
  password_hash: string;
  email?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  last_login?: Date;
}

export interface UserCreateInput {
  username: string;
  password: string;
  email?: string;
}

export interface UserUpdateInput {
  email?: string;
  is_active?: boolean;
  password?: string;
}

class DatabaseService {
  private pool: pg.Pool;
  private initialized = false;

  constructor() {
    const databaseUrl = process.env.DATABASE_URL;
    
    if (!databaseUrl) {
      throw new Error('DATABASE_URL environment variable is required');
    }

    this.pool = new Pool({
      connectionString: databaseUrl,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    // Handle pool errors
    this.pool.on('error', (err: any) => {
      console.error('Unexpected error on idle client', err);
    });
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      // Test connection
      const client = await this.pool.connect();
      console.log('✓ Database connection established');
      client.release();
      this.initialized = true;
    } catch (error) {
      console.error('Failed to connect to database:', error);
      throw error;
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
    this.initialized = false;
  }

  // User Management Methods

  async createUser(input: UserCreateInput): Promise<User> {
    const { username, password, email } = input;
    
    // Hash password
    const password_hash = await bcrypt.hash(password, 10);

    const query = `
      INSERT INTO users (username, password_hash, email)
      VALUES ($1, $2, $3)
      RETURNING id, username, password_hash, email, is_active, created_at, updated_at, last_login
    `;

    const result = await this.pool.query(query, [username, password_hash, email]);
    return result.rows[0];
  }

  async getUserByUsername(username: string): Promise<User | null> {
    const query = `
      SELECT id, username, password_hash, email, is_active, created_at, updated_at, last_login
      FROM users
      WHERE username = $1
    `;

    const result = await this.pool.query(query, [username]);
    return result.rows[0] || null;
  }

  async getUserById(id: number): Promise<User | null> {
    const query = `
      SELECT id, username, password_hash, email, is_active, created_at, updated_at, last_login
      FROM users
      WHERE id = $1
    `;

    const result = await this.pool.query(query, [id]);
    return result.rows[0] || null;
  }

  async listUsers(includeInactive = false): Promise<Omit<User, 'password_hash'>[]> {
    const query = includeInactive
      ? `SELECT id, username, email, is_active, created_at, updated_at, last_login FROM users ORDER BY created_at DESC`
      : `SELECT id, username, email, is_active, created_at, updated_at, last_login FROM users WHERE is_active = true ORDER BY created_at DESC`;

    const result = await this.pool.query(query);
    return result.rows;
  }

  async updateUser(id: number, input: UserUpdateInput): Promise<User | null> {
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (input.email !== undefined) {
      updates.push(`email = $${paramIndex++}`);
      values.push(input.email);
    }

    if (input.is_active !== undefined) {
      updates.push(`is_active = $${paramIndex++}`);
      values.push(input.is_active);
    }

    if (input.password !== undefined) {
      const password_hash = await bcrypt.hash(input.password, 10);
      updates.push(`password_hash = $${paramIndex++}`);
      values.push(password_hash);
    }

    if (updates.length === 0) {
      return this.getUserById(id);
    }

    values.push(id);
    const query = `
      UPDATE users
      SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $${paramIndex}
      RETURNING id, username, password_hash, email, is_active, created_at, updated_at, last_login
    `;

    const result = await this.pool.query(query, values);
    return result.rows[0] || null;
  }

  async deleteUser(id: number): Promise<boolean> {
    const query = `DELETE FROM users WHERE id = $1`;
    const result = await this.pool.query(query, [id]);
    return (result.rowCount || 0) > 0;
  }

  async deactivateUser(id: number): Promise<boolean> {
    const query = `UPDATE users SET is_active = false WHERE id = $1`;
    const result = await this.pool.query(query, [id]);
    return (result.rowCount || 0) > 0;
  }

  async updateLastLogin(userId: number): Promise<void> {
    const query = `UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1`;
    await this.pool.query(query, [userId]);
  }

  async verifyPassword(username: string, password: string): Promise<User | null> {
    const user = await this.getUserByUsername(username);
    
    if (!user || !user.is_active) {
      return null;
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    
    if (!isValid) {
      return null;
    }

    // Update last login
    await this.updateLastLogin(user.id);

    return user;
  }

  // Session Management (optional - for token blacklisting/tracking)

  async createSession(userId: number, tokenJti: string, expiresAt: Date): Promise<void> {
    const query = `
      INSERT INTO sessions (user_id, token_jti, expires_at)
      VALUES ($1, $2, $3)
    `;
    await this.pool.query(query, [userId, tokenJti, expiresAt]);
  }

  async isSessionValid(tokenJti: string): Promise<boolean> {
    const query = `
      SELECT id FROM sessions
      WHERE token_jti = $1 AND expires_at > CURRENT_TIMESTAMP
    `;
    const result = await this.pool.query(query, [tokenJti]);
    return result.rows.length > 0;
  }

  async invalidateSession(tokenJti: string): Promise<void> {
    const query = `DELETE FROM sessions WHERE token_jti = $1`;
    await this.pool.query(query, [tokenJti]);
  }

  async cleanExpiredSessions(): Promise<void> {
    const query = `DELETE FROM sessions WHERE expires_at < CURRENT_TIMESTAMP`;
    await this.pool.query(query);
  }
}

// Export singleton instance
export const db = new DatabaseService();
