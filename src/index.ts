import { fromHono } from "chanfana";
import { Hono } from "hono";
import { OauthToken } from "./endpoints/oauth";

const app = new Hono<{ Bindings: Env }>();

const openapi = fromHono(app, {
  docs_url: "/",
});

openapi.post("/oauth/token", OauthToken);

export default app;