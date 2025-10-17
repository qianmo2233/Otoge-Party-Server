import { z } from "zod";
import { randomUUID } from "crypto";
import { D1Database } from "@cloudflare/workers-types";
import { BillingSchema } from "../models/billingModel";
import { calculateBillingHours } from "../utils/time";
import { RepositoryResult } from "../types";

export type Billing = z.infer<typeof BillingSchema>;

export class BillingRepository {
    constructor(private db: D1Database) { }

    /** 获取账单列表 */
    async getList(): Promise<RepositoryResult<Billing[]>> {
        try {
            const result = await this.db
                .prepare("SELECT * FROM billings ORDER BY start_time DESC")
                .all();
            return { success: true, data: (result.results ?? []) as Billing[] };
        } catch (err) {
            return { success: false, error: String(err) };
        }
    }

    /** 根据 ID 获取账单 */
    async getById(id: string): Promise<RepositoryResult<Billing | null>> {
        try {
            const result = await this.db
                .prepare("SELECT * FROM billings WHERE id = ?")
                .bind(id)
                .first<Billing>();
            return { success: true, data: result ?? null };
        } catch (err) {
            return { success: false, error: String(err) };
        }
    }

    /** 获取用户未完成账单 */
    async getUncompletedByUserId(
        user_id: string
    ): Promise<RepositoryResult<Billing | null>> {
        try {
            const result = await this.db
                .prepare("SELECT * FROM billings WHERE user_id = ? AND completed = 0 LIMIT 1")
                .bind(user_id)
                .first<Billing>();
            return { success: true, data: result ?? null };
        } catch (err) {
            return { success: false, error: String(err) };
        }
    }

    /** 获取用户的所有账单 */
    async getByUserId(user_id: string): Promise<RepositoryResult<Billing[]>> {
        try {
            const result = await this.db
                .prepare("SELECT * FROM billings WHERE user_id = ? ORDER BY start_time DESC")
                .bind(user_id)
                .all();
            return { success: true, data: (result.results ?? []) as Billing[] };
        } catch (err) {
            return { success: false, error: String(err) };
        }
    }

    /** 创建账单 */
    async create(data: Billing): Promise<RepositoryResult<Billing>> {
        try {
            const parsed = BillingSchema.parse({ ...data, id: data.id ?? randomUUID() });

            await this.db
                .prepare(
                    `INSERT INTO billings (
            id, user_id, service_id, start_time, end_time,
            billing_hours, use_topup, use_pass, final_price,
            source_pass_id, completed
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
                )
                .bind(
                    parsed.id,
                    parsed.user_id,
                    parsed.service_id,
                    parsed.start_time,
                    parsed.end_time,
                    parsed.billing_hours,
                    parsed.use_topup,
                    parsed.use_pass,
                    parsed.final_price,
                    parsed.source_pass_id,
                    parsed.completed
                )
                .run();

            return { success: true, data: parsed };
        } catch (err) {
            return { success: false, error: String(err) };
        }
    }

    /** 更新账单 */
    async update(
        data: Partial<Billing> & { id: string }
    ): Promise<RepositoryResult<Billing>> {
        try {
            const existingResult = await this.getById(data.id);
            if (!existingResult.success) return existingResult;
            if (!existingResult.data) return { success: false, error: "Billing not found" };

            const updated = { ...existingResult.data, ...data };
            const parsed = BillingSchema.parse(updated);

            await this.db
                .prepare(
                    `UPDATE billings SET
            user_id = ?, service_id = ?, start_time = ?, end_time = ?,
            billing_hours = ?, use_topup = ?, use_pass = ?, final_price = ?,
            source_pass_id = ?, completed = ?
          WHERE id = ?`
                )
                .bind(
                    parsed.user_id,
                    parsed.service_id,
                    parsed.start_time,
                    parsed.end_time,
                    parsed.billing_hours,
                    parsed.use_topup,
                    parsed.use_pass,
                    parsed.final_price,
                    parsed.source_pass_id,
                    parsed.completed,
                    parsed.id
                )
                .run();

            return { success: true, data: parsed };
        } catch (err) {
            return { success: false, error: String(err) };
        }
    }

    /** 开始计费 */
    async startBilling(params: {
        user_id: string;
        service_id: string;
        start_time: string;
    }): Promise<RepositoryResult<Billing>> {
        try {
            const billing: Billing = {
                id: randomUUID(),
                user_id: params.user_id,
                service_id: params.service_id,
                start_time: params.start_time,
                end_time: null,
                billing_hours: null,
                use_topup: false,
                use_pass: false,
                final_price: null,
                source_pass_id: null,
                completed: false,
            };
            return await this.create(billing);
        } catch (err) {
            return { success: false, error: String(err) };
        }
    }

    /** 结束计费 */
    async endBilling(id: string, end_time: string): Promise<RepositoryResult<Billing>> {
        try {
            const existingResult = await this.getById(id);
            if (!existingResult.success) return existingResult;
            const existing = existingResult.data;
            if (!existing) return { success: false, error: "Billing not found" };
            if (existing.completed) return { success: false, error: "Billing already completed" };

            const billingHours = calculateBillingHours(existing.start_time, end_time);

            const updated: Billing = {
                ...existing,
                billing_hours: billingHours,
                end_time,
            };

            const parsed = BillingSchema.parse(updated);

            await this.db
                .prepare(
                    `UPDATE billings SET end_time = ?, billing_hours = ? WHERE id = ?`
                )
                .bind(parsed.end_time, parsed.billing_hours, parsed.id)
                .run();

            return { success: true, data: parsed };
        } catch (err) {
            return { success: false, error: String(err) };
        }
    }
}