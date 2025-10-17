import { randomUUID } from "crypto";
import { D1Database } from "@cloudflare/workers-types";
import { PassSchema, Pass } from "../models/passModel";
import { RepositoryResult } from "../types"; // 假设你将类型放在 ../types 或类似位置

export class PassRepository {
    private db: D1Database;

    constructor(db: D1Database) {
        this.db = db;
    }

    /** 创建新 Pass */
    async create(data: Omit<Pass, "id"> & { id?: string }): Promise<RepositoryResult<Pass>> {
        try {
            const parsed = PassSchema.parse({
                ...data,
                id: data.id ?? randomUUID(), // 自动生成 UUID
            });

            const {
                id,
                name,
                price,
                hours_included,
                valid_days,
                daily_bonus_drink,
                extend_on_remaining,
                overuse_discount,
                support_discount,
                level,
            } = parsed;

            await this.db
                .prepare(
                    `INSERT INTO passes 
                (id, name, price, hours_included, valid_days, daily_bonus_drink, extend_on_remaining, overuse_discount, support_discount, level)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                )
                .bind(
                    id,
                    name,
                    price,
                    hours_included,
                    valid_days,
                    daily_bonus_drink ? 1 : 0,
                    extend_on_remaining ? 1 : 0,
                    overuse_discount ?? null,
                    support_discount ? 1 : 0,
                    level ?? null
                )
                .run();

            return { success: true, data: parsed };
        } catch (err: any) {
            return { success: false, error: err.message ?? "Failed to create pass" };
        }
    }

    /** 获取所有 Pass */
    async getList(): Promise<RepositoryResult<Pass[]>> {
        try {
            const result = await this.db.prepare(`SELECT * FROM passes`).all();
            const passes = (result.results || []).map(this.mapRowToPass);
            return { success: true, data: passes };
        } catch (err: any) {
            return { success: false, error: err.message ?? "Failed to fetch passes" };
        }
    }

    /** 根据 ID 获取 Pass */
    async getById(id: string): Promise<RepositoryResult<Pass | null>> {
        try {
            const result = await this.db
                .prepare(`SELECT * FROM passes WHERE id = ?`)
                .bind(id)
                .first();

            return { success: true, data: result ? this.mapRowToPass(result) : null };
        } catch (err: any) {
            return { success: false, error: err.message ?? "Failed to fetch pass" };
        }
    }

    /** 更新 Pass */
    async update(id: string, data: Partial<Omit<Pass, "id">>): Promise<RepositoryResult<Pass>> {
        try {
            const existing = await this.getById(id);
            if (!existing.success) return existing;
            if (!existing.data) return { success: false, error: "Pass not found" };

            const updated = PassSchema.parse({ ...existing.data, ...data });

            await this.db
                .prepare(
                    `UPDATE passes SET
                name = ?, price = ?, hours_included = ?, valid_days = ?,
                daily_bonus_drink = ?, extend_on_remaining = ?, overuse_discount = ?,
                support_discount = ?, level = ?
              WHERE id = ?`
                )
                .bind(
                    updated.name,
                    updated.price,
                    updated.hours_included,
                    updated.valid_days,
                    updated.daily_bonus_drink ? 1 : 0,
                    updated.extend_on_remaining ? 1 : 0,
                    updated.overuse_discount ?? null,
                    updated.support_discount ? 1 : 0,
                    updated.level ?? null,
                    id
                )
                .run();

            return { success: true, data: updated };
        } catch (err: any) {
            return { success: false, error: err.message ?? "Failed to update pass" };
        }
    }

    /** 删除 Pass */
    async delete(id: string): Promise<RepositoryResult<boolean>> {
        try {
            const result = await this.db
                .prepare(`DELETE FROM passes WHERE id = ?`)
                .bind(id)
                .run();

            // D1 返回对象里可能有 success 字段或 changes 数量
            const deleted = (result as any).success || (result as any).changes > 0;
            return { success: true, data: deleted };
        } catch (err: any) {
            return { success: false, error: err.message ?? "Failed to delete pass" };
        }
    }

    /** 工具：映射行数据到 Pass 对象 */
    private mapRowToPass(row: Record<string, any>): Pass {
        return {
            id: row.id,
            name: row.name,
            price: Number(row.price),
            hours_included: Number(row.hours_included),
            valid_days: Number(row.valid_days),
            daily_bonus_drink: Boolean(row.daily_bonus_drink),
            extend_on_remaining: Boolean(row.extend_on_remaining),
            overuse_discount: row.overuse_discount !== null ? Number(row.overuse_discount) : null,
            support_discount: Boolean(row.support_discount),
            level: row.level !== null ? Number(row.level) : null,
        };
    }
}