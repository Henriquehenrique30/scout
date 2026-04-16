import { Router, type IRouter } from "express";
import healthRouter from "./health";
import leaguesRouter from "./leagues";
import playersRouter from "./players";
import pipelineRouter from "./pipeline";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(leaguesRouter);
router.use(playersRouter);
router.use(pipelineRouter);
router.use(dashboardRouter);

export default router;
