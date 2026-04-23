import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { getAuth } from "@clerk/express";
import healthRouter from "./health";
import leaguesRouter from "./leagues";
import playersRouter from "./players";
import pipelineRouter from "./pipeline";
import dashboardRouter from "./dashboard";
import adminRouter from "./admin";

const router: IRouter = Router();

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Não autorizado" });
    return;
  }
  next();
}

router.use(healthRouter);
router.use(requireAuth as any);
router.use(adminRouter);
router.use(leaguesRouter);
router.use(playersRouter);
router.use(pipelineRouter);
router.use(dashboardRouter);

export default router;
