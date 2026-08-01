import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(request) {
  try {
    const body = await request.json();
    const description = String(body?.description || "").trim();
    const amount = Number(body?.amount);
    const type = body?.type === "credit" ? "credit" : "debit";
    const dateRaw = body?.date;
    const categoryId = body?.categoryId || null;

    if (!description) {
      return NextResponse.json({ error: "Description is required." }, { status: 400 });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: "Enter a valid amount greater than 0." }, { status: 400 });
    }
    if (!dateRaw) {
      return NextResponse.json({ error: "Date is required." }, { status: 400 });
    }

    const date = new Date(dateRaw);
    if (Number.isNaN(date.getTime())) {
      return NextResponse.json({ error: "Invalid date." }, { status: 400 });
    }

    if (categoryId) {
      const exists = await prisma.category.findUnique({ where: { id: categoryId } });
      if (!exists) {
        return NextResponse.json({ error: "Category not found." }, { status: 404 });
      }
    }

    const transaction = await prisma.transaction.create({
      data: {
        date,
        description,
        amount: Math.abs(amount),
        type,
        source: "manual",
        categoryId,
        categorizedBy: categoryId ? "manual" : "none",
        rawText: null,
      },
      include: { category: true },
    });

    return NextResponse.json({ transaction });
  } catch (error) {
    console.error("create transaction error", error);
    return NextResponse.json(
      { error: error.message || "Failed to create transaction." },
      { status: 500 }
    );
  }
}
