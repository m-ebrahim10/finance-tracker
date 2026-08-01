import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { suggestPatternFromDescription } from "@/lib/rules";

export async function PATCH(request, { params }) {
  const { id } = await params;
  const body = await request.json();
  const {
    categoryId,
    saveAsRule,
    clearCategory,
    description,
    amount,
    type,
    date,
  } = body;

  const data = {};

  if (clearCategory) {
    const uncategorized = await prisma.category.findFirst({
      where: { name: "Uncategorized" },
    });
    data.categoryId = uncategorized?.id ?? null;
    data.categorizedBy = "none";
  } else if (categoryId !== undefined) {
    if (!categoryId) {
      return NextResponse.json({ error: "categoryId is required." }, { status: 400 });
    }
    data.categoryId = categoryId;
    data.categorizedBy = "manual";
  }

  if (description !== undefined) {
    const trimmed = String(description).trim();
    if (!trimmed) {
      return NextResponse.json({ error: "Description cannot be empty." }, { status: 400 });
    }
    data.description = trimmed;
  }

  if (amount !== undefined) {
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      return NextResponse.json({ error: "Amount must be greater than 0." }, { status: 400 });
    }
    data.amount = Math.abs(num);
  }

  if (type !== undefined) {
    if (type !== "debit" && type !== "credit") {
      return NextResponse.json({ error: "Type must be debit or credit." }, { status: 400 });
    }
    data.type = type;
  }

  if (date !== undefined) {
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) {
      return NextResponse.json({ error: "Invalid date." }, { status: 400 });
    }
    data.date = d;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No changes provided." }, { status: 400 });
  }

  const transaction = await prisma.transaction.update({
    where: { id },
    data,
    include: { category: true },
  });

  let rule = null;
  const ruleCategoryId = clearCategory ? null : categoryId || transaction.categoryId;
  if (saveAsRule && ruleCategoryId) {
    const pattern = suggestPatternFromDescription(transaction.description);
    if (pattern) {
      rule = await prisma.categoryRule.create({
        data: {
          pattern,
          categoryId: ruleCategoryId,
          matchType: "contains",
          priority: 0,
        },
      });
    }
  }

  return NextResponse.json({
    transaction,
    rule,
    suggestedPattern: suggestPatternFromDescription(transaction.description),
  });
}

export async function DELETE(_request, { params }) {
  const { id } = await params;
  try {
    await prisma.transaction.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
  }
}
