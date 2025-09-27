import { Str, OpenAPIRoute } from "chanfana";
import { z } from "zod";
import { type AppContext } from "../types";
import { sign, verify } from "hono/jwt";

export class OauthToken extends OpenAPIRoute {
  schema = {
    tags: ["OAuth2"],
    summary: "通过 code 或 refresh_token 换取 Bearer Token",
    request: {
      body: {
        content: {
          "application/json": {
            schema: z.object({
              grant_type: z.enum(["authorization_code", "refresh_token"]),
              code: z.string().optional(),
              refresh_token: z.string().optional(),
            }),
          },
        },
      },
    },
    responses: {
      "200": {
        description: "返回 Bearer Token",
        content: {
          "application/json": {
            schema: z.object({
              access_token: z.string(),
              refresh_token: z.string(),
              token_type: z.literal("Bearer"),
              expires_in: z.number(),
            }),
          },
        },
      },
    },
  };

  async handle(c: AppContext) {
    const data = await this.getValidatedData<typeof this.schema>();
    const { grant_type, code, refresh_token } = data.body;

    const now = Math.floor(Date.now() / 1000);
    const expiry = parseInt(c.env.JWT_EXPIRATION);
    const refreshExpiry = parseInt(c.env.JWT_REFRESH_EXPIRATION);

    if (grant_type === "authorization_code") {
      if (!code) {
        return c.json({ error: "missing code" }, 400);
      }

      const appid = c.env.WX_APPID;
      const secret = c.env.WX_SECRET;

      const wxUrl = `https://api.weixin.qq.com/sns/jscode2session?appid=${appid}&secret=${secret}&js_code=${code}&grant_type=authorization_code`;

      const resp = await fetch(wxUrl);
      const json = await resp.json<any>();

      if (json.errcode) {
        return c.json({ error: json.errmsg, code: json.errcode }, 400);
      }

      const { openid, session_key } = json;

      const exp = now + expiry;
      const payload = { sub: openid, exp, iat: now };
      const token = await sign(payload, c.env.JWT_SECRET);

      const refreshExp = now + refreshExpiry;
      const refreshPayload = { sub: openid, exp: refreshExp, iat: now };
      const newRefreshToken = await sign(refreshPayload, c.env.JWT_SECRET);

      await c.env.DB.prepare(
        `INSERT INTO user_sessions (openid, session_key, refresh_token) 
         VALUES (?, ?, ?)
         ON CONFLICT(openid) DO UPDATE SET refresh_token = excluded.refresh_token`
      ).bind(openid, session_key, newRefreshToken).run();

      return {
        access_token: token,
        refresh_token: newRefreshToken,
        token_type: "Bearer",
        expires_in: expiry,
      };
    }

    if (grant_type === "refresh_token") {
      if (!refresh_token) {
        return c.json({ error: "missing refresh_token" }, 400);
      }

      try {
        // 校验 refresh_token
        const decoded = await verify(refresh_token, c.env.JWT_SECRET);

        const dbRes = await c.env.DB.prepare(
          `SELECT refresh_token FROM user_sessions WHERE openid = ?`
        ).bind(decoded.sub).first();

        if (!dbRes || dbRes.refresh_token !== refresh_token) {
          return c.json({ error: "invalid refresh_token" }, 401);
        }

        const exp = now + expiry;
        const payload = { sub: decoded.sub, exp, iat: now };
        const token = await sign(payload, c.env.JWT_SECRET);

        return {
          access_token: token,
          refresh_token,
          token_type: "Bearer",
          expires_in: expiry,
        };
      } catch (e) {
        return c.json({ error: "invalid refresh_token" }, 401);
      }
    }

    return c.json({ error: "unsupported grant_type" }, 400);
  }
}