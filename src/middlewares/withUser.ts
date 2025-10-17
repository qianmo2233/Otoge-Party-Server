import { UserRepository } from "../repositories/userRepository";
import { AppContext } from "../types";

export const withUser = async (c: AppContext, next: Function) => {
    const openid = c.get("openid");
    if (!openid) {
        return c.json({ error: "Unauthorized" }, 401);
    }

    const repo = new UserRepository(c.env.DB);
    const result = await repo.getByOpenId(openid);
    if (result.success === false) {
        console.error("Database error:", result.error);
        return c.json({ error: "Internal server error" }, 500);
    }
    if (!result.data) {
        return c.json({ error: "User not found" }, 404);
    }

    c.set("user", result.data);
    await next();
}