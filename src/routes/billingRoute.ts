import { fromHono } from "chanfana";
import { Hono } from "hono";
import { AppEnv } from "../types";
import {
    createBilling,
    endBilling,
    getBillingById,
    getBillings,
    startBilling,
    updateBilling
} from "../endpoints/billing";
import { requireAuth } from "../middlewares/requireAuth";
import { requireAdmin } from "../middlewares/requireAdmin";
import { withUser } from "../middlewares/withUser";

const hono = new Hono<AppEnv>();

const billingRoute = fromHono(hono);

billingRoute.use("/*", requireAuth);
billingRoute.use("/create", requireAdmin);
billingRoute.use("/update", requireAdmin);
billingRoute.use("/all", requireAdmin);
billingRoute.use("/:id", requireAdmin);
billingRoute.use("/start", withUser);
billingRoute.use("/end", withUser);

billingRoute.get("/all", getBillings);
billingRoute.get("/:id", getBillingById);
billingRoute.post("/create", createBilling);
billingRoute.patch("/update", updateBilling);
billingRoute.post("/start", startBilling);
billingRoute.post("/end", endBilling);

export { billingRoute };