import { OpenAPIRoute } from "chanfana";
import { PassSchema } from "../models/passModel";
import z from "zod";
import { PassRepository } from "../repositories/passRepository";
import { AppContext } from "../types";

export class GetPassList extends OpenAPIRoute {
    schema = {
        tags: ["Pass"],
        summary: "获取所有的 Pass 种类",
        responses: {
            "200": {
                description: "返回 Pass 列表",
                content: {
                    "application/json": {
                        schema: z.array(PassSchema),
                    },
                },
            },
        },
    };
    async handle(c: AppContext) {
        const repo = new PassRepository(c.env.DB);
        const result = await repo.getList();
        if (result.success == false) return c.json({ error: result.error }, 500);
        return c.json(result.data);
    }
}

export class CreatePass extends OpenAPIRoute {
    schema = {
        tags: ["Pass"],
        summary: "创建一个新的 Pass 种类",
        request: {
            body: {
                content: {
                    "application/json": {
                        schema: PassSchema.omit({ id: true }),
                    },
                },
            },
        },
        responses: {
            "200": {
                description: "返回创建的 Pass",
                content: {
                    "application/json": {
                        schema: PassSchema,
                    },
                },
            },
            "400": {
                description: "创建失败",
                content: {
                    "application/json": {
                        schema: z.object({ error: z.string() }),
                    },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const data = await this.getValidatedData<typeof this.schema>();
        const repo = new PassRepository(c.env.DB);
        const result = await repo.create(data.body);

        if (result.success == false) {
            return c.json({ error: result.error }, 400);
        }

        return c.json(result.data);
    }
}

export class UpdatePass extends OpenAPIRoute {
    schema = {
        tags: ["Pass"],
        summary: "更新一个 Pass 种类",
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
                        schema: PassSchema.omit({ id: true }),
                    },
                },
            },
        },
        responses: {
            "404": {
                description: "Pass not found",
                content: {
                    "application/json": {
                        schema: z.object({
                            error: z.string(),
                        }),
                    },
                },
            },
            "200": {
                description: "返回更新的 Pass",
                content: {
                    "application/json": {
                        schema: PassSchema,
                    },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const repo = new PassRepository(c.env.DB);
        const { id } = c.req.param();
        const result = await repo.getById(id);
        if (result.success == false) return c.json({ error: result.error }, 500);
        if (!result.data) {
            return c.json({ error: "Pass not found" }, 404);
        }
        const data = await this.getValidatedData<typeof this.schema>();
        const updateded = await repo.update(id, data.body);
        if (updateded.success == false) return c.json({ error: updateded.error }, 500);
        return c.json(updateded.data);
    }
}

export class DeletePass extends OpenAPIRoute {
    schema = {
        tags: ["Pass"],
        summary: "删除一个 Pass 种类",
        params: [
            {
                name: "id",
                in: "path",
                required: true,
                schema: { type: "string" },
            },
        ],
        responses: {
            "404": {
                description: "Pass not found",
                content: {
                    "application/json": {
                        schema: z.object({
                            error: z.string(),
                        }),
                    },
                },
            },
            "200": {
                description: "删除成功",
                content: {
                    "application/json": {
                        schema: z.object({
                            success: z.boolean(),
                        }),
                    },
                },
            },
        },
    };

    async handle(c: AppContext) {
        const repo = new PassRepository(c.env.DB);
        const { id } = c.req.param();
        const result = await repo.getById(id);
        if (result.success == false) return c.json({ error: result.error }, 500);
        if (!result.data) {
            return c.json({ error: "Pass not found" }, 404);
        }
        const deleted = await repo.delete(id);
        if (deleted.success == false) return c.json({ error: deleted.error }, 500);
        return c.json({ success: true });
    }
}