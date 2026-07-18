import { Router, type IRouter } from "express";
import { eq, and, sql, type SQL } from "drizzle-orm";
import { db, validationLogsTable } from "@workspace/db";
import { ListValidationLogsQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

// GET /validation-logs
router.get("/validation-logs", async (req, res): Promise<void> => {
  const parsed = ListValidationLogsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { entryId, action, limit = 50, offset = 0 } = parsed.data;

  const conditions: SQL[] = [];

  if (entryId !== undefined) {
    conditions.push(eq(validationLogsTable.entryId, entryId));
  }
  if (action) {
    conditions.push(eq(validationLogsTable.action, action));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const logs = await db
    .select()
    .from(validationLogsTable)
    .where(whereClause)
    .orderBy(sql`${validationLogsTable.createdAt} DESC`)
    .limit(limit)
    .offset(offset);

  res.json(
    logs.map((log) => ({
      id: log.id,
      entryId: log.entryId,
      matchedEntryId: log.matchedEntryId ?? null,
      action: log.action,
      similarityScore: log.similarityScore,
      reason: log.reason ?? null,
      createdAt: log.createdAt.toISOString(),
    }))
  );
});

export default router;
