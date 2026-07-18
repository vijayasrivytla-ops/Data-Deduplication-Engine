import { Router, type IRouter } from "express";
import healthRouter from "./health";
import entriesRouter from "./entries";
import validationLogsRouter from "./validation-logs";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(entriesRouter);
router.use(validationLogsRouter);
router.use(statsRouter);

export default router;
