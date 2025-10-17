import { OpenAPIRoute } from "chanfana";
import z from "zod";
import { BillingSchema, CreateBillingSchema } from "../models/billingModel";
import { BillingRepository } from "../repositories/billingRepository";
import { AppContext } from "../types";

export class getBillings extends OpenAPIRoute {
    schema = {
        tags: ["Billing"],
        summary: "Get Billings",
        responses: {
            "200": {
                description: "A list of all billings",
                content: {
                    "application/json": {
                        schema: z.array(BillingSchema),
                    },
                },
            },
            "500": {
                description: "Internal error",
                content: {
                    "application/json": { schema: z.object({ error: z.string() }) },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const repo = new BillingRepository(c.env.DB);
        const result = await repo.getList();

        if (result.success == false) {
            return c.json({ error: result.error }, 500);
        }

        return c.json(result.data);
    }
}

export class createBilling extends OpenAPIRoute {
    schema = {
        tags: ["Billing"],
        summary: "Create a new billing",
        request: {
            body: {
                content: {
                    "application/json": {
                        schema: CreateBillingSchema,
                    },
                },
            },
        },
        responses: {
            "200": {
                description: "The created billing",
                content: {
                    "application/json": { schema: BillingSchema },
                },
            },
            "400": {
                description: "Invalid billing data",
                content: {
                    "application/json": { schema: z.object({ error: z.string() }) },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const data = await this.getValidatedData<typeof this.schema>();
        const repo = new BillingRepository(c.env.DB);
        const result = await repo.create(data.body);

        if (result.success == false) {
            return c.json({ error: result.error }, 400);
        }

        return c.json(result.data);
    }
}

export class updateBilling extends OpenAPIRoute {
    schema = {
        tags: ["Billing"],
        summary: "Update a billing",
        request: {
            body: {
                content: {
                    "application/json": {
                        schema: BillingSchema,
                    },
                },
            },
        },
        responses: {
            "404": {
                description: "Billing not found",
                content: {
                    "application/json": { schema: z.object({ error: z.string() }) },
                },
            },
            "200": {
                description: "The updated billing",
                content: {
                    "application/json": { schema: BillingSchema },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const data = await this.getValidatedData<typeof this.schema>();
        const repo = new BillingRepository(c.env.DB);

        // 检查账单是否存在
        const existing = await repo.getById(data.body.id);
        if (existing.success == false) return c.json({ error: existing.error }, 500);
        if (!existing.data) return c.json({ error: "Billing not found" }, 404);

        // 更新账单
        const updated = await repo.update(data.body);
        if (updated.success == false) {
            return c.json({ error: updated.error }, 400);
        }

        return c.json(updated.data);
    }
}

export class getBillingById extends OpenAPIRoute {
    schema = {
        tags: ["Billing"],
        summary: "Get a billing by ID",
        params: [
            {
                name: "id",
                in: "path",
                required: true,
                schema: { type: "string" },
            },
        ],
        responses: {
            "200": {
                description: "The billing with the specified ID",
                content: {
                    "application/json": { schema: BillingSchema },
                },
            },
            "404": {
                description: "Billing not found",
                content: {
                    "application/json": { schema: z.object({ error: z.string() }) },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const { id } = c.req.param();
        const repo = new BillingRepository(c.env.DB);
        const result = await repo.getById(id);

        if (result.success == false) {
            return c.json({ error: result.error }, 500);
        }
        if (!result.data) {
            return c.json({ error: "Billing not found" }, 404);
        }

        return c.json(result.data);
    }
}

export class startBilling extends OpenAPIRoute {
    schema = {
        tags: ["Billing"],
        summary: "Start a billing session",
        responses: {
            "200": {
                description: "Billing session started",
                content: {
                    "application/json": {
                        schema: z.object({
                            success: z.boolean(),
                            billing_id: z.string().uuid(),
                        }),
                    },
                },
            },
            "400": {
                description: "Cannot start billing session due to existing uncomplete billing",
                content: {
                    "application/json": { schema: z.object({ error: z.string() }) },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const user = c.get("user");
        const repo = new BillingRepository(c.env.DB);

        // 检查是否有未完成的计费
        const existing = await repo.getUncompletedByUserId(user.user_id);
        if (existing.success == false) return c.json({ error: existing.error }, 500);
        if (existing.data) {
            return c.json({ error: "Existing uncompleted billing session" }, 400);
        }

        const now = new Date().toISOString();
        const newBilling = await repo.startBilling({
            user_id: user.user_id,
            service_id: "00000000-0000-0000-0000-000000000000", // 默认服务 ID
            start_time: now,
        });

        if (newBilling.success == false) {
            return c.json({ error: newBilling.error }, 400);
        }

        return c.json({ success: true, billing_id: newBilling.data.id });
    }
}

export class endBilling extends OpenAPIRoute {
    schema = {
        tags: ["Billing"],
        summary: "End a billing session",
        responses: {
            "200": {
                description: "Billing session ended",
                content: {
                    "application/json": {
                        schema: z.object({
                            success: z.boolean(),
                            billing: BillingSchema,
                        }),
                    },
                },
            },
            "400": {
                description: "Cannot end billing session due to no existing uncomplete billing",
                content: {
                    "application/json": { schema: z.object({ error: z.string() }) },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const user = c.get("user");
        const repo = new BillingRepository(c.env.DB);

        const existing = await repo.getUncompletedByUserId(user.user_id);
        if (existing.success == false) return c.json({ error: existing.error }, 500);
        if (!existing.data) {
            return c.json({ error: "No existing uncompleted billing session" }, 400);
        }

        const now = new Date().toISOString();
        const ended = await repo.endBilling(existing.data.id, now);

        if (ended.success == false) {
            return c.json({ error: ended.error }, 400);
        }

        return c.json({ success: true, billing: ended.data });
    }
}