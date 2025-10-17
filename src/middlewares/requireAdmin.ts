import { AppContext } from "../types";

export const requireAdmin = async (c: AppContext, next: Function) => {
    const db = c.env.DB as D1Database;
    const openid = c.get("openid");

    if (!openid) {
        return c.json({ error: "Missing openid" }, 400);
    }

    const result = await db
        .prepare("SELECT admin FROM `users` WHERE openid = ? LIMIT 1")
        .bind(openid)
        .first<{ admin: number }>();

    if (!result) {
        return c.json({ error: "User not found" }, 404);
    }

    if (result.admin !== 1) {
        return c.json({ error: "Forbidden" }, 403);
    }

    await next();
};