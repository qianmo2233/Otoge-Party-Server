import { z } from "zod";
import { randomUUID } from "crypto";
import { UserPassSchema } from "../models/userPassModel";
import { RepositoryResult } from "../types";

export class UserPassRepository {
    constructor(private db: D1Database) { }

    /**
     * 创建用户通行证
     */
    async createUserPass(
        data: z.infer<typeof UserPassSchema>
    ): Promise<RepositoryResult<z.infer<typeof UserPassSchema>>> {
        try {
            const parsed = UserPassSchema.parse(data);
            const id = parsed.id || randomUUID();

            await this.db
                .prepare(
                    `
                INSERT INTO user_passes (
                    id, user_id, pass_id, hours_remaining, activated_at, valid_until
                ) VALUES (?, ?, ?, ?, ?, ?)
            `
                )
                .bind(
                    id,
                    parsed.user_id,
                    parsed.pass_id,
                    parsed.hours_remaining,
                    parsed.activated_at ?? new Date().toISOString(),
                    parsed.valid_until ?? null
                )
                .run();

            return { success: true, data: { id, ...parsed } };
        } catch (e: any) {
            return { success: false, error: e.message };
        }
    }

    /**
     * 根据用户 ID 获取通行证
     */
    async getByUserId(
        user_id: string
    ): Promise<RepositoryResult<z.infer<typeof UserPassSchema> | null>> {
        try {
            const result = await this.db
                .prepare(`SELECT * FROM user_passes WHERE user_id = ?`)
                .bind(user_id)
                .first();

            return { success: true, data: result ?? null };
        } catch (e: any) {
            return { success: false, error: e.message };
        }
    }

    /**
     * 根据 pass_id 获取通行证
     */
    async getByPassId(
        pass_id: string
    ): Promise<RepositoryResult<z.infer<typeof UserPassSchema> | null>> {
        try {
            const result = await this.db
                .prepare(`SELECT * FROM user_passes WHERE pass_id = ?`)
                .bind(pass_id)
                .first();

            return { success: true, data: result ?? null };
        } catch (e: any) {
            return { success: false, error: e.message };
        }
    }

    /**
     * 更新剩余时间
     */
    async updateHoursRemaining(
        id: string,
        hours_remaining: number
    ): Promise<RepositoryResult<z.infer<typeof UserPassSchema> | null>> {
        try {
            await this.db
                .prepare(`UPDATE user_passes SET hours_remaining = ? WHERE id = ?`)
                .bind(hours_remaining, id)
                .run();

            const result = await this.db
                .prepare(`SELECT * FROM user_passes WHERE id = ?`)
                .bind(id)
                .first();

            return { success: true, data: result ?? null };
        } catch (e: any) {
            return { success: false, error: e.message };
        }
    }

    /**
     * 更新任意字段
     */
    async updateUserPass(
        id: string,
        data: Partial<z.infer<typeof UserPassSchema>>
    ): Promise<RepositoryResult<z.infer<typeof UserPassSchema> | null>> {
        try {
            const keys = Object.keys(data);
            if (keys.length === 0)
                return { success: true, data: null };

            const setClause = keys.map((k) => `${k} = ?`).join(", ");
            const values = keys.map((k) => (data as any)[k]);

            await this.db
                .prepare(`UPDATE user_passes SET ${setClause} WHERE id = ?`)
                .bind(...values, id)
                .run();

            const result = await this.db
                .prepare(`SELECT * FROM user_passes WHERE id = ?`)
                .bind(id)
                .first();

            return { success: true, data: result ?? null };
        } catch (e: any) {
            return { success: false, error: e.message };
        }
    }

    /**
     * 删除通行证
     */
    async deleteById(id: string): Promise<RepositoryResult<boolean>> {
        try {
            await this.db
                .prepare(`DELETE FROM user_passes WHERE id = ?`)
                .bind(id)
                .run();

            return { success: true, data: true };
        } catch (e: any) {
            return { success: false, error: e.message };
        }
    }
}