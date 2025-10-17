import {
  UserSchema,
  CreateUserSchema,
  UpdateUserSchema,
  type User,
  type CreateUserInput,
  type UpdateUserInput
} from "../models/userModel";
import { RepositoryResult } from "../types";

export class UserRepository {
  constructor(private db: D1Database) { }

  /**
   * 根据 user_id 获取用户
   */
  async getById(user_id: string): Promise<RepositoryResult<User | null>> {
    const row = await this.db
      .prepare("SELECT * FROM users WHERE user_id = ? LIMIT 1")
      .bind(user_id)
      .first<User>();

    if (!row) return { success: true, data: null };

    const parsed = UserSchema.safeParse(row);
    if (!parsed.success) {
      return { success: false, error: parsed.error.message };
    }

    return { success: true, data: parsed.data };
  }

  /**
   * 根据 openid 获取用户
   */
  async getByOpenId(openid: string): Promise<RepositoryResult<User | null>> {
    const row = await this.db
      .prepare("SELECT * FROM users WHERE openid = ? LIMIT 1")
      .bind(openid)
      .first<User>();

    if (!row) return { success: true, data: null };

    const parsed = UserSchema.safeParse(row);
    if (!parsed.success) {
      return { success: false, error: parsed.error.message };
    }

    return { success: true, data: parsed.data };
  }

  /**
   * 检查用户是否存在
   */
  async existsByOpenId(openid: string): Promise<RepositoryResult<boolean>> {
    const row = await this.db
      .prepare("SELECT 1 FROM users WHERE openid = ? LIMIT 1")
      .bind(openid)
      .first();

    return { success: true, data: !!row };
  }

  /**
   * 创建新用户（随机 id & username）
   */
  async createWithOpenId(openid: string): Promise<RepositoryResult<User>> {
    const result = await this.db
      .prepare(
        `
        INSERT INTO users (user_id, username, openid)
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
      return { success: false, error: "Failed to create user" };
    }

    const parsed = UserSchema.safeParse(result);
    if (!parsed.success) {
      return { success: false, error: parsed.error.message };
    }

    return { success: true, data: parsed.data };
  }

  /**
   * 根据完整输入创建用户
   */
  async create(input: CreateUserInput): Promise<RepositoryResult<User>> {
    const parsedInput = CreateUserSchema.safeParse(input);
    if (!parsedInput.success) {
      return { success: false, error: parsedInput.error.message };
    }

    const uuid = crypto.randomUUID();
    const result = await this.db
      .prepare(
        `
        INSERT INTO users (user_id, username, birthday, billing_preference, openid, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING *
        `
      )
      .bind(
        uuid,
        parsedInput.data.username,
        parsedInput.data.birthday,
        parsedInput.data.billing_preference,
        parsedInput.data.openid
      )
      .first<User>();

    if (!result) {
      return { success: false, error: "Failed to create user" };
    }

    const parsed = UserSchema.safeParse(result);
    if (!parsed.success) {
      return { success: false, error: parsed.error.message };
    }

    return { success: true, data: parsed.data };
  }

  /**
   * 获取或创建用户
   */
  async getOrCreate(openid: string): Promise<RepositoryResult<User>> {
    const existing = await this.getByOpenId(openid);
    if (!existing.success) return existing;
    if (existing.data) return { success: true, data: existing.data };

    return this.createWithOpenId(openid);
  }

  /**
   * 更新用户
   */
  async update(user_id: string, updates: UpdateUserInput): Promise<RepositoryResult<User | null>> {
    const parsedInput = UpdateUserSchema.safeParse(updates);
    if (!parsedInput.success) {
      return { success: false, error: parsedInput.error.message };
    }

    const data = parsedInput.data;

    if (Object.keys(data).length === 0) {
      return this.getById(user_id); // 没有更新字段，直接返回
    }

    const setClauses = Object.keys(data)
      .map((k) => `${k} = ?`)
      .join(", ");
    const values = Object.values(data);

    const result = await this.db
      .prepare(
        `
        UPDATE users
        SET ${setClauses}, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
        RETURNING *
        `
      )
      .bind(...values, user_id)
      .first<User>();

    if (!result) return { success: true, data: null };

    const parsed = UserSchema.safeParse(result);
    if (!parsed.success) {
      return { success: false, error: parsed.error.message };
    }

    return { success: true, data: parsed.data };
  }

  /**
   * 删除用户
   */
  async delete(user_id: string): Promise<RepositoryResult<boolean>> {
    const result = await this.db
      .prepare("DELETE FROM users WHERE user_id = ?")
      .bind(user_id)
      .run();

    return { success: true, data: result.success };
  }
}