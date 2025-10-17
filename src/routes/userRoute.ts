import { Hono } from "hono";
import { AppEnv } from "../types";
import { fromHono } from "chanfana";
import {
    CreateUser,
    CreateUserByOpenId,
    DeleteUserById,
    getBillings,
    GetUserAssets,
    GetUserById,
    GetUserByOpenId,
    UpdateUser,
    UpdateUserById
} from "../endpoints/user";
import { requireAuth } from "../middlewares/requireAuth";
import { withUser } from "../middlewares/withUser";
import { requireAdmin } from "../middlewares/requireAdmin";

const hono = new Hono<AppEnv>();

const userRoute = fromHono(hono);

userRoute.use("/*", requireAuth);
userRoute.use("/self", withUser);
userRoute.use("/assets", withUser);
userRoute.use("/create", requireAdmin);
userRoute.use("/update", withUser);
userRoute.use("/billings", withUser);
userRoute.use("/update/:id", requireAdmin);
userRoute.use("/delete/:id", requireAdmin);
userRoute.use("/id/:id", requireAdmin);

userRoute.get("/self", GetUserByOpenId);
userRoute.get("/billings", getBillings);
userRoute.get("/assets", GetUserAssets);
userRoute.post("/create", CreateUser);
userRoute.post("/init", CreateUserByOpenId);
userRoute.patch("/update", UpdateUser);
userRoute.patch("/update/:id", UpdateUserById);
userRoute.delete("/delete/:id", DeleteUserById);
userRoute.get("/id/:id", GetUserById);

export { userRoute };