import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { categorizeTransactions } from "@/lib/categorize";

export const runtime = "nodejs";

function fingerprint(row) {
  const date = String(row.date).slice(0, 10);
  const description = String(row.description || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  const amount = Number(row.amount).toFixed(2);
  const type = row.type === "credit" ? "credit" : "debit";
  return `${date}|${description}|${amount}|${type}`;
}

/**
 * POST /api/import/commit
 * Body: { batchId, rows, skipDuplicates?: boolean }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { batchId, rows, skipDuplicates = true } = body;

    if (!batchId || !Array.isArray(rows)) {
      return NextResponse.json({ error: "batchId and rows are required." }, { status: 400 });
    }

    const batch = await prisma.importBatch.findUnique({ where: { id: batchId } });
    if (!batch) {
      return NextResponse.json({ error: "Import batch not found." }, { status: 404 });
    }

    const included = rows.filter((r) => r.include !== false);
    if (included.length === 0) {
      return NextResponse.json({ error: "No rows selected to import." }, { status: 400 });
    }

    const categorized = await categorizeTransactions(included);

    let toCreate = categorized;
    let skippedDuplicates = 0;

    if (skipDuplicates && categorized.length > 0) {
      const dates = categorized.map((r) => new Date(r.date));
      const minDate = new Date(Math.min(...dates.map((d) => d.getTime())));
      const maxDate = new Date(Math.max(...dates.map((d) => d.getTime())));
      // expand range by 1 day for timezone edge cases
      minDate.setUTCDate(minDate.getUTCDate() - 1);
      maxDate.setUTCDate(maxDate.getUTCDate() + 1);

      const existing = await prisma.transaction.findMany({
        where: { date: { gte: minDate, lte: maxDate } },
        select: { date: true, description: true, amount: true, type: true },
      });
      const existingKeys = new Set(
        existing.map((t) =>
          fingerprint({
            date: t.date.toISOString(),
            description: t.description,
            amount: t.amount,
            type: t.type,
          })
        )
      );

      toCreate = [];
      for (const row of categorized) {
        const key = fingerprint(row);
        if (existingKeys.has(key)) {
          skippedDuplicates += 1;
        } else {
          toCreate.push(row);
          existingKeys.add(key);
        }
      }
    }

    if (toCreate.length === 0) {
      await prisma.importBatch.update({
        where: { id: batchId },
        data: { status: "committed" },
      });
      return NextResponse.json({
        imported: 0,
        skippedDuplicates,
        batchId,
        message:
          skippedDuplicates > 0
            ? "All selected rows already exist — nothing new imported."
            : "Nothing to import.",
      });
    }

    const created = await prisma.$transaction(
      toCreate.map((row) =>
        prisma.transaction.create({
          data: {
            date: new Date(row.date),
            description: row.description,
            amount: Number(row.amount),
            type: row.type === "credit" ? "credit" : "debit",
            rawText: row.rawText || null,
            source: batch.source,
            categoryId: row.categoryId || null,
            categorizedBy: row.categorizedBy || "none",
            importBatchId: batchId,
          },
        })
      )
    );

    await prisma.importBatch.update({
      where: { id: batchId },
      data: { status: "committed" },
    });

    return NextResponse.json({
      imported: created.length,
      skippedDuplicates,
      batchId,
    });
  } catch (error) {
    console.error("commit error", error);
    return NextResponse.json(
      { error: error.message || "Failed to save transactions." },
      { status: 500 }
    );
  }
}
