import type { AppContext, Env } from "../types";

const KV_KEY = "wechat_access_token";
const SAFE_BUFFER_SECONDS = 300;

const WX_ERROR_MAP: Record<number, string> = {
  "-1": "系统繁忙",
  40001: "AppSecret 错误或 access_token 已失效",
  40013: "不合法的 AppID",
  40002: "不合法的 grant_type",
  40125: "不合法的 secret",
  40243: "AppSecret 已被冻结",
  50004: "禁止使用 token 接口",
  50007: "账号已冻结",
};

async function readToken(kv: KVNamespace) {
  const data = await kv.get(KV_KEY, "json");
  if (!data) return null;
  return data as { token: string; expires_at: number };
}

async function writeToken(kv: KVNamespace, token: string, expiresAt: number) {
  await kv.put(KV_KEY, JSON.stringify({ token, expires_at: expiresAt }), {
    expiration: expiresAt, // 过期自动清理
  });
}

async function fetchWeChatAccessToken(appid: string, secret: string) {
  const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${appid}&secret=${secret}`;
  const resp = await fetch(url);
  const data = (await resp.json()) as any;

  if (data?.errcode) {
    const msg =
      WX_ERROR_MAP[data.errcode] ??
      `wechat api error ${data.errcode}: ${data?.errmsg ?? "unknown"}`;
    const e: any = new Error(msg);
    e.wx = data;
    throw e;
  }

  return {
    token: data.access_token as string,
    expiresIn: Number(data.expires_in),
  };
}

export async function refreshWxAccessTokenIfNeeded(env: Env) {
  const now = Math.floor(Date.now() / 1000);

  const row = await readToken(env.WECHAT_KV);
  if (row && row.expires_at > now + SAFE_BUFFER_SECONDS) {
    return { token: row.token, from: "kv" as const, expires_at: row.expires_at };
  }

  const { token, expiresIn } = await fetchWeChatAccessToken(
    env.WX_APPID,
    env.WX_SECRET
  );
  const expiresAt = now + expiresIn;

  const after = await readToken(env.WECHAT_KV);
  if (after && after.expires_at > now + SAFE_BUFFER_SECONDS) {
    return { token: after.token, from: "kv_after" as const, expires_at: after.expires_at };
  }

  await writeToken(env.WECHAT_KV, token, expiresAt);
  return { token, from: "wechat" as const, expires_at: expiresAt };
}

export async function ensureWxAccessToken(c: AppContext, next: Function) {
  try {
    const now = Math.floor(Date.now() / 1000);
    let row = await readToken(c.env.WECHAT_KV);

    if (!row || row.expires_at <= now + SAFE_BUFFER_SECONDS) {
      try {
        row = await refreshWxAccessTokenIfNeeded(c.env);
      } catch (err: any) {
        console.error("refresh error", err?.wx ?? err?.message);
        return c.json({ error: "failed_get_wx_access_token", detail: err?.message }, 502);
      }
    }

    c.set("wx_access_token", row.token);
    c.set("wx_access_token_expires_at", row.expires_at);
    await next();
  } catch (err) {
    console.error("ensureWxAccessToken outer error:", err);
    return c.json({ error: "internal_error", detail: String(err) }, 500);
  }
}