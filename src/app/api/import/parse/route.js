import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { parsePdfText } from "@/lib/parsePdf";
import { parseCsvText } from "@/lib/parseCsv";

export const runtime = "nodejs";

/**
 * POST /api/import/parse
 * Accepts a PDF or CSV file, extracts candidate transactions, creates an ImportBatch.
 * Nothing is saved as a Transaction yet — that happens on /api/import/commit after review.
 */
export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    const fileName = file.name || "upload";
    const lower = fileName.toLowerCase();
    const isPdf = lower.endsWith(".pdf");
    const isCsv = lower.endsWith(".csv") || lower.endsWith(".txt");

    if (!isPdf && !isCsv) {
      return NextResponse.json(
        { error: "Please upload a .pdf or .csv file." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let parsed;

    if (isPdf) {
      // pdf-parse v2: construct PDFParse with the file buffer, then pull text
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      const pdfData = await parser.getText();
      await parser.destroy();
      parsed = parsePdfText(pdfData.text || "");
    } else {
      parsed = parseCsvText(buffer.toString("utf8"));
    }

    const batch = await prisma.importBatch.create({
      data: {
        fileName,
        source: isPdf ? "pdf" : "csv",
        status: "pending",
        parseNotes: parsed.notes.join("\n"),
      },
    });

    return NextResponse.json({
      batchId: batch.id,
      fileName,
      source: isPdf ? "pdf" : "csv",
      notes: parsed.notes,
      rows: parsed.rows,
      headers: parsed.headers || null,
      mapping: parsed.mapping || null,
      rawData: parsed.rawData || null,
    });
  } catch (error) {
    console.error("parse error", error);
    return NextResponse.json(
      { error: error.message || "Failed to parse file." },
      { status: 500 }
    );
  }
}
