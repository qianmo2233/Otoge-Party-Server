import { OpenAPIRoute } from "chanfana";
import { type AppContext } from "../types";
import { UserSchema } from "../models/user";
import { UserRepository } from "../repositories/user";

export class UserInfo extends OpenAPIRoute {
  schema = {
    tags: ["User"],
    summary: "获取用户信息",
    responses: {
      "200": {
        description: "返回用户信息，如果用户不存在则创建新用户",
        content: {
          "application/json": {
            schema: UserSchema,
          },
        },
      },
      "500": {
        description: "服务器错误",
      },
    },
  };

  async handle(c: AppContext) {
    try {
      const openid = c.get("openid") as string;
      const repo = new UserRepository(c.env.DB);

      const user = await repo.getOrCreate(openid);

      return user;
    } catch (err) {
      console.error("UserInfo error:", err);
      return c.json({ error: "Failed to fetch user" }, 500);
    }
  }
}