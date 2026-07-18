import { Router, type IRouter } from "express";
import { eq, ilike, and, or, sql, type SQL } from "drizzle-orm";
import { db, entriesTable, validationLogsTable } from "@workspace/db";
import {
  ListEntriesQueryParams,
  SubmitEntryBody,
  ValidateEntryBody,
  GetEntryParams,
  DeleteEntryParams,
  ClassifyEntryParams,
  ClassifyEntryBody,
  GetEntryMatchesParams,
} from "@workspace/api-zod";
import { hashContent, checkSimilarity } from "../lib/similarity";

const router: IRouter = Router();

// GET /entries
router.get("/entries", async (req, res): Promise<void> => {
  const parsed = ListEntriesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { status, category, search, limit = 50, offset = 0 } = parsed.data;

  const conditions: SQL[] = [];

  if (status) {
    conditions.push(eq(entriesTable.status, status));
  }
  if (category) {
    conditions.push(eq(entriesTable.category, category));
  }
  if (search) {
    conditions.push(
      or(
        ilike(entriesTable.content, `%${search}%`),
        ilike(entriesTable.source, `%${search}%`)
      ) as SQL
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [entries, countResult] = await Promise.all([
    db
      .select()
      .from(entriesTable)
      .where(whereClause)
      .orderBy(sql`${entriesTable.createdAt} DESC`)
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(entriesTable)
      .where(whereClause),
  ]);

  res.json({
    entries: entries.map(toApiEntry),
    total: countResult[0]?.count ?? 0,
  });
});

// POST /entries/validate — must come before /entries/:id
router.post("/entries/validate", async (req, res): Promise<void> => {
  const parsed = ValidateEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { content, category } = parsed.data;
  const candidateHash = hashContent(content);

  const existing = await db
    .select({ id: entriesTable.id, content: entriesTable.content, contentHash: entriesTable.contentHash })
    .from(entriesTable)
    .where(eq(entriesTable.category, category));

  const result = checkSimilarity(content, candidateHash, existing);

  let matchedEntry = null;
  if (result.matchedEntryId !== null) {
    const [found] = await db
      .select()
      .from(entriesTable)
      .where(eq(entriesTable.id, result.matchedEntryId))
      .limit(1);
    matchedEntry = found ? toApiEntry(found) : null;
  }

  res.json({
    isRedundant: result.isRedundant,
    classification: result.classification,
    similarityScore: result.similarityScore,
    matchedEntry,
    details: result.details,
  });
});

// POST /entries
router.post("/entries", async (req, res): Promise<void> => {
  const parsed = SubmitEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { content, category, source } = parsed.data;
  const candidateHash = hashContent(content);

  const existing = await db
    .select({ id: entriesTable.id, content: entriesTable.content, contentHash: entriesTable.contentHash })
    .from(entriesTable)
    .where(eq(entriesTable.category, category));

  const check = checkSimilarity(content, candidateHash, existing);

  const now = new Date();

  const [entry] = await db
    .insert(entriesTable)
    .values({
      content,
      contentHash: candidateHash,
      category,
      source,
      status: check.classification,
      similarityScore: check.similarityScore > 0 ? check.similarityScore : null,
      matchedEntryId: check.matchedEntryId,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await db.insert(validationLogsTable).values({
    entryId: entry.id,
    matchedEntryId: check.matchedEntryId,
    action: check.isRedundant ? "rejected" : "accepted",
    similarityScore: check.similarityScore,
    reason: check.details,
    createdAt: now,
  });

  let matchedEntry = null;
  if (check.matchedEntryId !== null) {
    const [found] = await db
      .select()
      .from(entriesTable)
      .where(eq(entriesTable.id, check.matchedEntryId))
      .limit(1);
    matchedEntry = found ? toApiEntry(found) : null;
  }

  const statusCode = check.isRedundant ? 409 : 201;

  res.status(statusCode).json({
    accepted: !check.isRedundant,
    entry: toApiEntry(entry),
    validation: {
      isRedundant: check.isRedundant,
      classification: check.classification,
      similarityScore: check.similarityScore,
      matchedEntry,
      details: check.details,
    },
  });
});

// GET /entries/:id
router.get("/entries/:id", async (req, res): Promise<void> => {
  const parsed = GetEntryParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid entry ID" });
    return;
  }

  const [entry] = await db
    .select()
    .from(entriesTable)
    .where(eq(entriesTable.id, parsed.data.id))
    .limit(1);

  if (!entry) {
    res.status(404).json({ error: "Entry not found" });
    return;
  }

  res.json(toApiEntry(entry));
});

// DELETE /entries/:id
router.delete("/entries/:id", async (req, res): Promise<void> => {
  const parsed = DeleteEntryParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid entry ID" });
    return;
  }

  const [entry] = await db
    .select()
    .from(entriesTable)
    .where(eq(entriesTable.id, parsed.data.id))
    .limit(1);

  if (!entry) {
    res.status(404).json({ error: "Entry not found" });
    return;
  }

  await db.delete(entriesTable).where(eq(entriesTable.id, parsed.data.id));

  res.json({ success: true, message: "Entry deleted" });
});

// PATCH /entries/:id/classify
router.patch("/entries/:id/classify", async (req, res): Promise<void> => {
  const paramsParsed = ClassifyEntryParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid entry ID" });
    return;
  }

  const bodyParsed = ClassifyEntryBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(entriesTable)
    .where(eq(entriesTable.id, paramsParsed.data.id))
    .limit(1);

  if (!existing) {
    res.status(404).json({ error: "Entry not found" });
    return;
  }

  const { status, reason } = bodyParsed.data;

  const [updated] = await db
    .update(entriesTable)
    .set({ status, updatedAt: new Date() })
    .where(eq(entriesTable.id, paramsParsed.data.id))
    .returning();

  await db.insert(validationLogsTable).values({
    entryId: paramsParsed.data.id,
    matchedEntryId: existing.matchedEntryId,
    action: "reclassified",
    similarityScore: existing.similarityScore ?? 0,
    reason: reason ?? `Status changed from ${existing.status} to ${status}`,
    createdAt: new Date(),
  });

  res.json(toApiEntry(updated));
});

// GET /entries/:id/matches
router.get("/entries/:id/matches", async (req, res): Promise<void> => {
  const parsed = GetEntryMatchesParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid entry ID" });
    return;
  }

  const [entry] = await db
    .select()
    .from(entriesTable)
    .where(eq(entriesTable.id, parsed.data.id))
    .limit(1);

  if (!entry) {
    res.status(404).json({ error: "Entry not found" });
    return;
  }

  // Return entries that point to this entry as their match, or this entry's own match
  const matches = await db
    .select()
    .from(entriesTable)
    .where(
      or(
        eq(entriesTable.matchedEntryId, parsed.data.id),
        entry.matchedEntryId ? eq(entriesTable.id, entry.matchedEntryId) : sql`false`
      )
    );

  res.json(matches.map(toApiEntry));
});

// Helper to camelCase the DB row
function toApiEntry(entry: typeof entriesTable.$inferSelect) {
  return {
    id: entry.id,
    content: entry.content,
    contentHash: entry.contentHash,
    category: entry.category,
    source: entry.source,
    status: entry.status,
    similarityScore: entry.similarityScore ?? null,
    matchedEntryId: entry.matchedEntryId ?? null,
    createdAt: entry.createdAt.toISOString(),
    updatedAt: entry.updatedAt.toISOString(),
  };
}

export default router;
