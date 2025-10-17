import { OpenAPIRoute } from "chanfana";
import { insertUserTopupSchema, userTopupSchema } from "../models/topupModel";
import z from "zod";
import { UserTopupsRepo } from "../repositories/topupRepository";

//
// -----------------------------
// 获取所有充值记录
// -----------------------------
export class ListUserTopups extends OpenAPIRoute {
    schema = {
        summary: "获取用户充值记录",
        description: "获取所有充值记录，或通过 user_id 过滤",
        tags: ["Assets"],
        query: z.object({
            user_id: z.string().optional(),
        }),
        responses: {
            200: {
                description: "充值记录列表",
                content: {
                    "application/json": {
                        schema: z.array(userTopupSchema),
                    },
                },
            },
            500: { description: "数据库错误" },
        },
    };

    async handle(c) {
        const db = c.env.DB;
        const repo = new UserTopupsRepo(db);
        const { user_id } = c.req.valid("query");

        const result = await repo.list(user_id);
        if (result.success == false) return c.json({ error: result.error }, 500);

        return c.json(result.data ?? [], 200);
    }
}

//
// -----------------------------
// 根据 ID 获取充值记录
// -----------------------------
export class GetUserTopup extends OpenAPIRoute {
    schema = {
        summary: "获取指定充值记录",
        description: "根据 ID 获取单条充值记录",
        tags: ["Assets"],
        request: {
            params: z.object({
                id: z.string(),
            }),
        },
        responses: {
            200: {
                description: "单条充值记录",
                content: {
                    "application/json": { schema: userTopupSchema },
                },
            },
            404: { description: "未找到记录" },
            500: { description: "数据库错误" },
        },
    };

    async handle(c) {
        const db = c.env.DB;
        const repo = new UserTopupsRepo(db);
        const { id } = c.req.valid("param");

        const result = await repo.get(id);
        if (result.success == false) return c.json({ error: result.error }, 500);
        if (!result.data) return c.json({ error: "Not Found" }, 404);

        return c.json(result.data);
    }
}

//
// -----------------------------
// 创建充值记录
// -----------------------------
export class CreateUserTopup extends OpenAPIRoute {
    schema = {
        summary: "创建充值记录",
        description: "为指定用户创建一条充值记录",
        tags: ["Assets"],
        request: {
            body: {
                content: {
                    "application/json": {
                        schema: insertUserTopupSchema,
                    },
                },
            },
        },
        responses: {
            201: {
                description: "创建成功",
                content: {
                    "application/json": { schema: userTopupSchema },
                },
            },
            400: { description: "输入无效" },
            500: { description: "数据库错误" },
        },
    };

    async handle(c) {
        const db = c.env.DB;
        const repo = new UserTopupsRepo(db);
        const body = c.req.valid("json");

        const result = await repo.create(body);
        if (result.success == false) return c.json({ error: result.error }, 500);

        return c.json(result.data, 201);
    }
}

//
// -----------------------------
// 更新充值记录
// -----------------------------
export class UpdateUserTopup extends OpenAPIRoute {
    schema = {
        summary: "更新充值记录",
        description: "仅允许修改 hours_remaining 与 source 字段",
        tags: ["Assets"],
        request: {
            params: z.object({ id: z.string() }),
            body: {
                content: {
                    "application/json": {
                        schema: z.object({
                            hours_remaining: z.number().optional(),
                            source: z.string().optional(),
                        }),
                    },
                },
            },
        },
        responses: {
            200: {
                description: "更新后的记录",
                content: { "application/json": { schema: userTopupSchema } },
            },
            404: { description: "未找到记录" },
            500: { description: "数据库错误" },
        },
    };

    async handle(c) {
        const db = c.env.DB;
        const repo = new UserTopupsRepo(db);
        const { id } = c.req.valid("param");
        const body = c.req.valid("json");

        const result = await repo.update(id, body);
        if (result.success == false) return c.json({ error: result.error }, 500);
        if (!result.data) return c.json({ error: "Not Found" }, 404);

        return c.json(result.data);
    }
}

//
// -----------------------------
// 删除充值记录
// -----------------------------
export class DeleteUserTopup extends OpenAPIRoute {
    schema = {
        summary: "删除充值记录",
        description: "根据 ID 删除一条充值记录",
        tags: ["Assets"],
        request: {
            params: z.object({ id: z.string() }),
        },
        responses: {
            200: {
                description: "删除结果",
                content: {
                    "application/json": {
                        schema: z.object({ success: z.boolean(), error: z.string().optional() }),
                    },
                },
            },
            500: { description: "数据库错误" },
        },
    };

    async handle(c) {
        const db = c.env.DB;
        const repo = new UserTopupsRepo(db);
        const { id } = c.req.valid("param");

        const result = await repo.delete(id);
        if (result.success == false) return c.json({ success: false, error: result.error }, 500);

        return c.json({ success: result.data ?? false });
    }
}