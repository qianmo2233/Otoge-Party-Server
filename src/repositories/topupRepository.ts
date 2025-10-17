import z from "zod";
import { insertUserTopupSchema, UserTopup, userTopupSchema } from "../models/topupModel";
import { RepositoryResult } from "../types";

export class UserTopupsRepo {
    constructor(private db: D1Database) { }

    /**
     * 获取所有充值记录（可按用户筛选）
     */
    async list(userId?: string): Promise<RepositoryResult<UserTopup[]>> {
        try {
            let query = "SELECT * FROM user_topups";
            const params: any[] = [];

            if (userId) {
                query += " WHERE user_id = ?";
                params.push(userId);
            }

            query += " ORDER BY created_at DESC";
            const result = await this.db.prepare(query).bind(...params).all();

            const rows = result.results ?? [];
            const data = rows.map((r: any) => userTopupSchema.parse(r));

            return { success: true, data };
        } catch (err: any) {
            return { success: false, error: err.message ?? "Query failed" };
        }
    }

    /**
     * 根据 id 获取单条充值记录
     */
    async get(id: string): Promise<RepositoryResult<UserTopup>> {
        try {
            const result = await this.db
                .prepare("SELECT * FROM user_topups WHERE id = ?")
                .bind(id)
                .first();

            if (!result) {
                return { success: false, error: "NotFound" };
            }

            const data = userTopupSchema.parse(result);
            return { success: true, data };
        } catch (err: any) {
            return { success: false, error: err.message ?? "Query failed" };
        }
    }

    /**
     * 创建充值记录
     */
    async create(data: z.input<typeof insertUserTopupSchema>): Promise<RepositoryResult<UserTopup>> {
        try {
            const parsed = insertUserTopupSchema.parse(data);

            const id = parsed.id ?? crypto.randomUUID();
            const createdAt = new Date().toISOString();

            await this.db
                .prepare(
                    `
            INSERT INTO user_topups (id, user_id, hours_remaining, source, created_at)
            VALUES (?, ?, ?, ?, ?)
          `
                )
                .bind(id, parsed.user_id, parsed.hours_remaining, parsed.source, createdAt)
                .run();

            const created: UserTopup = {
                id,
                user_id: parsed.user_id,
                hours_remaining: parsed.hours_remaining,
                source: parsed.source,
                created_at: createdAt,
            };

            return { success: true, data: created };
        } catch (err: any) {
            return { success: false, error: err.message ?? "Create failed" };
        }
    }

    /**
     * 更新充值记录（仅允许修改 hours_remaining、source）
     */
    async update(
        id: string,
        data: Partial<Pick<UserTopup, "hours_remaining" | "source">>
    ): Promise<RepositoryResult<UserTopup>> {
        try {
            const record = await this.get(id);
            if (!record.success) {
                return { success: false, error: "NotFound" };
            }

            const updated = { ...record.data, ...data };

            await this.db
                .prepare(
                    `
            UPDATE user_topups
            SET hours_remaining = ?, source = ?
            WHERE id = ?
          `
                )
                .bind(updated.hours_remaining, updated.source, id)
                .run();

            return { success: true, data: updated };
        } catch (err: any) {
            return { success: false, error: err.message ?? "Update failed" };
        }
    }

    /**
     * 删除充值记录
     */
    async delete(id: string): Promise<RepositoryResult<boolean>> {
        try {
            const res = await this.db
                .prepare("DELETE FROM user_topups WHERE id = ?")
                .bind(id)
                .run();

            if (!res.success) {
                return { success: false, error: "Delete failed" };
            }

            return { success: true, data: true };
        } catch (err: any) {
            return { success: false, error: err.message ?? "Delete failed" };
        }
    }
}