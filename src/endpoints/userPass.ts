import { OpenAPIRoute } from "chanfana";
import { UpdateUserPassSchema, UserPassSchema } from "../models/userPassModel";
import { UserPassRepository } from "../repositories/userPassRepository";
import { AppContext } from "../types";
import z from "zod";
import { CreateBillingSchema } from "../models/billingModel";

// ------------------------------------------------------
// 1. 根据用户 ID 获取通行证
// ------------------------------------------------------
export class GetByUserId extends OpenAPIRoute {
    schema = {
        tags: ["Assets"],
        summary: "获取指定用户的 Pass",
        params: [
            {
                name: "user_id",
                in: "path",
                required: true,
                schema: { type: "string" },
            },
        ],
        responses: {
            "200": {
                description: "返回 Pass",
                content: {
                    "application/json": {
                        schema: UserPassSchema,
                    },
                },
            },
            "404": {
                description: "未找到用户通行证",
                content: {
                    "application/json": {
                        schema: z.object({ error: z.string() }),
                    },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const { user_id } = c.req.param();
        const repo = new UserPassRepository(c.env.DB);

        const result = await repo.getByUserId(user_id);
        if (result.success == false) return c.json({ error: result.error }, 500);
        if (!result.data) return c.json({ error: "User pass not found" }, 404);

        return c.json(result.data, 200);
    }
}

// ------------------------------------------------------
// 2. 根据 Pass ID 获取通行证
// ------------------------------------------------------
export class GetByPassId extends OpenAPIRoute {
    schema = {
        tags: ["Assets"],
        summary: "获取指定 Pass ID 的 Pass",
        params: [
            {
                name: "pass_id",
                in: "path",
                required: true,
                schema: { type: "string" },
            },
        ],
        responses: {
            "200": {
                description: "返回 Pass",
                content: {
                    "application/json": {
                        schema: UserPassSchema,
                    },
                },
            },
            "404": {
                description: "Pass not found",
                content: {
                    "application/json": {
                        schema: z.object({ error: z.string() }),
                    },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const { pass_id } = c.req.param();
        const repo = new UserPassRepository(c.env.DB);

        const result = await repo.getByPassId(pass_id);
        if (result.success == false) return c.json({ error: result.error }, 500);
        if (!result.data) return c.json({ error: "Pass not found" }, 404);

        return c.json(result.data, 200);
    }
}

// ------------------------------------------------------
// 3. 创建用户 Pass
// ------------------------------------------------------
export class CreateUserPass extends OpenAPIRoute {
    schema = {
        tags: ["Assets"],
        summary: "为用户创建一个新的 Pass",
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
            "201": {
                description: "返回创建的 Pass",
                content: {
                    "application/json": {
                        schema: UserPassSchema,
                    },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const data = await this.getValidatedData<typeof this.schema>();
        const repo = new UserPassRepository(c.env.DB);

        const result = await repo.createUserPass(data.body);
        if (result.success == false) return c.json({ error: result.error }, 500);

        return c.json(result.data, 201);
    }
}

// ------------------------------------------------------
// 4. 更新用户 Pass
// ------------------------------------------------------
export class UpdateUserPass extends OpenAPIRoute {
    schema = {
        tags: ["Assets"],
        summary: "更新用户的 Pass",
        params: [
            {
                name: "id",
                in: "path",
                required: true,
                schema: { type: "string" },
            },
        ],
        request: {
            body: {
                content: {
                    "application/json": {
                        schema: UpdateUserPassSchema,
                    },
                },
            },
        },
        responses: {
            "200": {
                description: "返回更新后的 Pass",
                content: {
                    "application/json": {
                        schema: UserPassSchema,
                    },
                },
            },
            "404": {
                description: "Pass not found",
                content: {
                    "application/json": {
                        schema: z.object({ error: z.string() }),
                    },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const { id } = c.req.param();
        const data = await this.getValidatedData<typeof this.schema>();
        const repo = new UserPassRepository(c.env.DB);

        const existing = await repo.getByPassId(id);
        if (existing.success == false) return c.json({ error: existing.error }, 500);
        if (!existing.data) return c.json({ error: "Pass not found" }, 404);

        const updated = await repo.updateUserPass(id, data.body);
        if (updated.success == false) return c.json({ error: updated.error }, 500);

        return c.json(updated.data, 200);
    }
}

// ------------------------------------------------------
// 5. 删除用户 Pass
// ------------------------------------------------------
export class DeleteUserPass extends OpenAPIRoute {
    schema = {
        tags: ["Assets"],
        summary: "删除用户的 Pass",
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
                description: "删除成功",
                content: {
                    "application/json": {
                        schema: z.object({ success: z.boolean() }),
                    },
                },
            },
            "404": {
                description: "Pass not found",
                content: {
                    "application/json": {
                        schema: z.object({ error: z.string() }),
                    },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const { id } = c.req.param();
        const repo = new UserPassRepository(c.env.DB);

        const existing = await repo.getByPassId(id);
        if (existing.success == false) return c.json({ error: existing.error }, 500);
        if (!existing.data) return c.json({ error: "Pass not found" }, 404);

        const deleted = await repo.deleteById(id);
        if (deleted.success == false) return c.json({ error: deleted.error }, 500);

        return c.json({ success: deleted.data }, 200);
    }
}