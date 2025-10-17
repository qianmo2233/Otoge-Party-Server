import type { Context } from "hono";
import { User } from "./models/userModel";

export type AppEnv = {
  Bindings: Env;
  Variables: {
    openid: string;
    session_key: string;
    wx_access_token: string;
    wx_access_token_expires_at: number;
    user: User;
  };
}

export type AppContext = Context<AppEnv>;

export interface Env {
  WX_APPID: string;
  WX_SECRET: string;
  JWT_SECRET: string;
  JWT_EXPIRATION: string;
  JWT_REFRESH_EXPIRATION: string;
  WECHAT_KV: KVNamespace;
  DB: D1Database;
}

export type RepositoryResult<T> = { success: true; data: T } | { success: false; error: string };