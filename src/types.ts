import type { Context } from "hono";

export type AppContext = Context<{
  Bindings: Env;
  Variables: {
    openid: string;
    session_key: string;
	wx_access_token: string;
	wx_access_token_expires_at: number;
  };
}>;

export interface Env {
  WX_APPID: string;
  WX_SECRET: string;
  JWT_SECRET: string;
  JWT_EXPIRATION: string;
  JWT_REFRESH_EXPIRATION: string;
  WECHAT_KV: KVNamespace;
  DB: D1Database;
}
