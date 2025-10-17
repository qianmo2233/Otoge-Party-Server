import { OpenAPIRoute } from "chanfana";
import { type AppContext } from "../types";
import { CreateUserSchema, UpdateUserSchema, UserSchema } from "../models/userModel";
import { UserRepository } from "../repositories/userRepository";
import z from "zod";
import { BillingSchema } from "../models/billingModel";
import { BillingRepository } from "../repositories/billingRepository";
import { UserPassRepository } from "../repositories/userPassRepository";
import { userTopupSchema } from "../models/topupModel";
import { UserPassSchema } from "../models/userPassModel";

/**
 * 获取当前用户信息 (通过 openid)
 */
export class GetUserByOpenId extends OpenAPIRoute {
  schema = {
    tags: ["User"],
    summary: "获取当前用户信息",
    responses: {
      "200": {
        description: "返回用户信息",
        content: {
          "application/json": {
            schema: UserSchema,
          },
        },
      },
    },
  };

  async handle(c: AppContext) {
    return c.json(c.get("user"));
  }
}

/**
 * 根据 ID 获取用户信息
 */
export class GetUserById extends OpenAPIRoute {
  schema = {
    tags: ["User"],
    summary: "根据 ID 获取用户",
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
        description: "返回用户信息",
        content: {
          "application/json": {
            schema: UserSchema,
          },
        },
      },
    },
  };

  async handle(c: AppContext) {
    const repo = new UserRepository(c.env.DB);
    const { id } = c.req.param();
    const user = await repo.getById(id);
    if (user.success === false) {
      return c.json({ error: "Internal server error" }, 500);
    }
    const { data } = user;
    if (!data) {
      return c.json({ error: "User not found" }, 404);
    }
    return c.json(data);
  }
}

export class getBillings extends OpenAPIRoute {
  schema = {
    tags: ["User"],
    summary: "获取当前用户的所有账单",
    responses: {
      "200": {
        description: "返回账单列表",
        content: {
          "application/json": {
            schema: z.array(BillingSchema),
          },
        },
      },
    },
  };

  async handle(c: AppContext) {
    const repo = new BillingRepository(c.env.DB);
    const user = c.get("user");
    const billings = await repo.getByUserId(user.user_id);
    return c.json(billings);
  }
}

export class GetUserAssets extends OpenAPIRoute {
  schema = {
    tags: ["User"],
    summary: "获取当前用户的所有资产（Pass 与 Topup）",
    responses: {
      "200": {
        description: "返回用户资产信息",
        content: {
          "application/json": {
            schema: z.object({
              passes: z.array(UserPassSchema.nullable()),
              topups: z.array(userTopupSchema),
            }),
          },
        },
      },
      "401": {
        description: "未登录",
        content: {
          "application/json": {
            schema: z.object({
              error: z.string(),
            }),
          },
        },
      },
    },
  };

  async handle(c: AppContext) {
    const { user_id } = c.get("user");

    const passRepo = new UserPassRepository(c.env.DB);
    const topupRepo = new UserRepository(c.env.DB);

    // 查询用户 Pass
    const passResult = await passRepo.getByUserId(user_id);
    // 查询用户 Topup 列表
    const topupResult = await topupRepo.getById(user_id);

    // 错误处理
    if (passResult.success == false) {
      return c.json({ error: passResult.error }, 500);
    }

    if (topupResult.success == false) {
      return c.json({ error: topupResult.error }, 500);
    }

    // 返回整合结果
    return c.json({
      passes: passResult.data ? [passResult.data] : [],
      topups: topupResult.data,
    });
  }
}

/**
 * 创建用户
 */
export class CreateUser extends OpenAPIRoute {
  schema = {
    tags: ["User"],
    summary: "创建用户",
    request: {
      body: {
        required: true,
        content: {
          "application/json": {
            schema: CreateUserSchema,
          },
        }
      },
    },
    responses: {
      "201": {
        description: "创建成功",
        content: {
          "application/json": {
            schema: z.object({
              success: z.boolean(),
              user: UserSchema,
            }),
          },
        },
      },
    },
  };

  async handle(c: AppContext) {
    const repo = new UserRepository(c.env.DB);
    const data = await this.getValidatedData<typeof this.schema>();
    const user = await repo.create(data.body);
    return c.json({ success: true, user }, 201);
  }
}

export class CreateUserByOpenId extends OpenAPIRoute {
  schema = {
    tags: ["User"],
    summary: "通过 openid 创建用户",
    responses: {
      "201": {
        description: "创建成功",
        content: {
          "application/json": {
            schema: z.object({
              success: z.boolean(),
              user: UserSchema,
            }),
          },
        },
      },
      "400": {
        description: "用户已存在",
        content: {
          "application/json": {
            schema: z.object({
              success: z.boolean(),
              user: UserSchema,
            }),
          },
        },
      },
    },
  };

  async handle(c: AppContext) {
    console.log("init")
    const repo = new UserRepository(c.env.DB);
    const openid = c.get("openid");
    const exist = await repo.existsByOpenId(openid);
    if (exist.success === false) {
      return c.json({ error: "OpenID not found" }, 404);
    }
    if (exist.data) {
      const user = await repo.getByOpenId(openid);
      if (user.success === true) {
        return c.json({ success: false, user: user.data }, 400);
      } else {
        return c.json({ error: "Internal server error" }, 500);
      }
    } else {
      const user = await repo.createWithOpenId(openid);
      if (user.success === true) {
        return c.json({ success: true, user: user.data }, 201);
      } else {
        return c.json({ error: "Internal server error" }, 500);
      }
    }
  }
}

/** 
 * 更新用户 (通过 ID)
 */
export class UpdateUserById extends OpenAPIRoute {
  schema = {
    tags: ["User"],
    summary: "更新用户",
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
        required: true,
        content: {
          "application/json": {
            schema: UpdateUserSchema,
          },
        },
      }
    },
    responses: {
      "200": {
        description: "更新成功",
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
    const repo = new UserRepository(c.env.DB);
    const { id } = c.req.param();
    const data = await this.getValidatedData<typeof this.schema>();
    await repo.update(id, data.body)
    return c.json({ success: true });
  }
}

/**
 * 更新用户
 */
export class UpdateUser extends OpenAPIRoute {
  schema = {
    tags: ["User"],
    summary: "更新用户",
    request: {
      body: {
        required: true,
        content: {
          "application/json": {
            schema: UpdateUserSchema,
          },
        },
      }
    },
    responses: {
      "200": {
        description: "更新成功",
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
    const repo = new UserRepository(c.env.DB);
    const data = await this.getValidatedData<typeof this.schema>();
    await repo.update(c.get("user").user_id, data.body)
    return c.json({ success: true });
  }
}

/**
 * 删除用户
 */
export class DeleteUserById extends OpenAPIRoute {
  schema = {
    tags: ["User"],
    summary: "删除用户",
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
            schema: z.object({
              success: z.boolean(),
            }),
          },
        },
      },
    },
  };

  async handle(c: AppContext) {
    const repo = new UserRepository(c.env.DB);
    const { id } = c.req.param();
    await repo.delete(id);
    return c.json({ success: true });
  }
}