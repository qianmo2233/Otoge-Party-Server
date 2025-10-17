import { Hono } from "hono";
import { AppEnv } from "../types";
import { fromHono } from "chanfana";
import { requireAuth } from "../middlewares/requireAuth";
import { requireAdmin } from "../middlewares/requireAdmin";
import { CreateUserPass, DeleteUserPass, GetByPassId, GetByUserId, UpdateUserPass } from "../endpoints/userPass";
import { CreateUserTopup, DeleteUserTopup, GetUserTopup, ListUserTopups, UpdateUserTopup } from "../endpoints/topup";

const hono = new Hono<AppEnv>();

const assetsRoute = fromHono(hono);

assetsRoute.use("/*", requireAuth);
assetsRoute.use("/*", requireAdmin);

assetsRoute.get("/pass/user/:user_id", GetByUserId);
assetsRoute.post("/pass/create", CreateUserPass);
assetsRoute.patch("/pass/update/:id", UpdateUserPass);
assetsRoute.delete("/pass/delete/:id", DeleteUserPass);
assetsRoute.get("/pass/:id", GetByPassId);
assetsRoute.get("/topup", ListUserTopups);
assetsRoute.get("/topup/:id", GetUserTopup);
assetsRoute.post("/topup", CreateUserTopup);
assetsRoute.patch("/topup/:id", UpdateUserTopup);
assetsRoute.delete("/topup/:id", DeleteUserTopup);

export { assetsRoute };