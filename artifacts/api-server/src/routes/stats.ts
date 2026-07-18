import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, entriesTable, validationLogsTable } from "@workspace/db";
import { GetRecentActivityQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

// GET /stats
router.get("/stats", async (req, res): Promise<void> => {
  const [counts] = await db
    .select({
      total: sql<number>`count(*)::int`,
      unique: sql<number>`count(*) filter (where status = 'unique')::int`,
      redundant: sql<number>`count(*) filter (where status = 'redundant')::int`,
      false_positive: sql<number>`count(*) filter (where status = 'false_positive')::int`,
    })
    .from(entriesTable);

  const [logCounts] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(validationLogsTable);

  const [recentCounts] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(entriesTable)
    .where(sql`created_at >= now() - interval '24 hours'`);

  const total = counts?.total ?? 0;
  const unique = counts?.unique ?? 0;
  const redundant = counts?.redundant ?? 0;
  const falsePositives = counts?.false_positive ?? 0;

  res.json({
    totalEntries: total,
    uniqueEntries: unique,
    redundantEntries: redundant,
    falsePositives,
    redundancyRate: total > 0 ? redundant / total : 0,
    totalValidations: logCounts?.total ?? 0,
    entriesLast24h: recentCounts?.count ?? 0,
  });
});

// GET /stats/recent-activity
router.get("/stats/recent-activity", async (req, res): Promise<void> => {
  const parsed = GetRecentActivityQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const limit = parsed.data.limit ?? 10;

  const logs = await db
    .select()
    .from(validationLogsTable)
    .orderBy(sql`${validationLogsTable.createdAt} DESC`)
    .limit(limit);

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

// GET /stats/category-breakdown
router.get("/stats/category-breakdown", async (req, res): Promise<void> => {
  const rows = await db
    .select({
      category: entriesTable.category,
      unique: sql<number>`count(*) filter (where status = 'unique')::int`,
      redundant: sql<number>`count(*) filter (where status = 'redundant')::int`,
      false_positive: sql<number>`count(*) filter (where status = 'false_positive')::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(entriesTable)
    .groupBy(entriesTable.category)
    .orderBy(sql`count(*) DESC`);

  res.json(
    rows.map((row) => ({
      category: row.category,
      unique: row.unique,
      redundant: row.redundant,
      false_positive: row.false_positive,
      total: row.total,
    }))
  );
});

export default router;
