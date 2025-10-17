import { fromHono } from "chanfana";
import { Hono } from "hono";
import { OauthToken } from "./endpoints/oauth";
import type { AppEnv } from "./types";
import { userRoute } from "./routes/userRoute";
import { billingRoute } from "./routes/billingRoute";
import { assetsRoute } from "./routes/assetsRoute";
import { passRoute } from "./routes/passRoute";

const app = new Hono<AppEnv>();

const openapi = fromHono(app, { docs_url: "/" });

openapi.get("/health", (c) => c.json({ status: "ok" }));
openapi.post("/oauth/token", OauthToken);

openapi.route("/user", userRoute);
openapi.route("/billing", billingRoute);
openapi.route("/assets", assetsRoute);
openapi.route("/pass", passRoute);


export default app;