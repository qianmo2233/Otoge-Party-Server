import { User } from "../models/user";

export class UserRepository {
  constructor(private db: D1Database) {}

  /**
   * 根据 user_id 获取用户
   */
  async getById(user_id: string): Promise<User | null> {
    const row = await this.db
      .prepare("SELECT * FROM user WHERE user_id = ? LIMIT 1")
      .bind(user_id)
      .first<User>();
    return row ?? null;
  }

  /**
   * 根据 openid 获取用户
   */
  async getByOpenId(openid: string): Promise<User | null> {
    const row = await this.db
      .prepare("SELECT * FROM user WHERE openid = ? LIMIT 1")
      .bind(openid)
      .first<User>();
    return row ?? null;
  }

  /**
   * 创建新用户（随机 id & username）
   */
  async createWithOpenId(openid: string): Promise<User> {
    const result = await this.db
      .prepare(
        `
        INSERT INTO user (user_id, username, openid)
        VALUES (
          lower(hex(randomblob(16))),
          'user_' || substr(hex(randomblob(16)), 1, 8),
          ?
        )
        RETURNING *
        `
      )
      .bind(openid)
      .first<User>();

    if (!result) {
      throw new Error("Failed to create user");
    }
    return result;
  }

  /**
   * 获取或创建用户
   */
  async getOrCreate(openid: string): Promise<User> {
    const existing = await this.getByOpenId(openid);
    if (existing) return existing;
    return this.createWithOpenId(openid);
  }

  /**
   * 更新用户
   * 传入部分字段即可（username、birthday、billing_preference）
   */
  async update(user_id: string, updates: Partial<Pick<User, "username" | "birthday" | "billing_preference">>): Promise<User | null> {
    if (Object.keys(updates).length === 0) {
      return this.getById(user_id); // 没有更新字段，直接返回
    }

    const setClauses = Object.keys(updates)
      .map((k) => `${k} = ?`)
      .join(", ");

    const values = Object.values(updates);

    const result = await this.db
      .prepare(
        `
        UPDATE user
        SET ${setClauses}, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
        RETURNING *
        `
      )
      .bind(...values, user_id)
      .first<User>();

    return result ?? null;
  }

  /**
   * 删除用户
   */
  async delete(user_id: string): Promise<boolean> {
    const result = await this.db
      .prepare("DELETE FROM user WHERE user_id = ?")
      .bind(user_id)
      .run();

    return result.success;
  }
}