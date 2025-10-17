import { Hono } from "hono";
import { AppEnv } from "../types";
import { fromHono } from "chanfana";
import { requireAuth } from "../middlewares/requireAuth";
import { CreatePass, GetPassList } from "../endpoints/pass";
import { requireAdmin } from "../middlewares/requireAdmin";

const hono = new Hono<AppEnv>();

const passRoute = fromHono(hono);

passRoute.use("/*", requireAuth);
passRoute.use("/create", requireAdmin);
passRoute.use("/update/:id", requireAdmin);
passRoute.use("/delete/:id", requireAdmin);

passRoute.get("/list", GetPassList)
passRoute.post("/create", CreatePass);
passRoute.patch("/update/:id", CreatePass);
passRoute.delete("/delete/:id", CreatePass);

export { passRoute };