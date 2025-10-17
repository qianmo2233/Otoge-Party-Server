import type { AppContext } from "../types";
import { verify } from "hono/jwt";

export const requireAuth = async (c: AppContext, next: Function) => {
    const token = c.req.header("Authorization")?.replace("Bearer ", "");
    //console.log(c.req.raw.headers);
    if (!token) {
        return c.json({ error: "Unauthorized" }, 401);
    }

    try {
        const payload = await verify(token, c.env.JWT_SECRET);
        const openid = payload.sub as string;

        const row = await c.env.DB.prepare(
            "SELECT session_key FROM user_sessions WHERE openid = ?"
        ).bind(openid).first();

        if (!row) {
            return c.json({ error: "Invalid token" }, 401);
        }

        c.set("openid", openid);
        c.set("session_key", row.session_key as string);
    } catch (e) {
        console.log(e);
        return c.json({ error: "Invalid token" }, 401);
    }

    await next();
}