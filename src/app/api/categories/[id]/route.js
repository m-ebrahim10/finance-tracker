import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function PATCH(request, { params }) {
  const { id } = await params;
  const body = await request.json();
  const name = body?.name?.trim();
  const color = body?.color?.trim();

  if (!name && !color) {
    return NextResponse.json(
      { error: "Provide a name and/or color to update." },
      { status: 400 }
    );
  }

  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Category not found." }, { status: 404 });
  }

  if (existing.name === "Uncategorized" && name && name !== "Uncategorized") {
    return NextResponse.json(
      { error: "The Uncategorized category cannot be renamed." },
      { status: 400 }
    );
  }

  if (name === "Uncategorized" && existing.name !== "Uncategorized") {
    return NextResponse.json(
      { error: "That name is reserved." },
      { status: 400 }
    );
  }

  try {
    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(name ? { name } : {}),
        ...(color ? { color } : {}),
      },
    });
    return NextResponse.json({ category });
  } catch {
    return NextResponse.json(
      { error: "A category with that name already exists." },
      { status: 409 }
    );
  }
}

export async function DELETE(_request, { params }) {
  const { id } = await params;

  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Category not found." }, { status: 404 });
  }

  if (existing.name === "Uncategorized") {
    return NextResponse.json(
      { error: "The Uncategorized category cannot be deleted." },
      { status: 400 }
    );
  }

  const fallback = await prisma.category.findFirst({
    where: { name: "Uncategorized" },
  });

  await prisma.$transaction([
    prisma.transaction.updateMany({
      where: { categoryId: id },
      data: {
        categoryId: fallback?.id ?? null,
        categorizedBy: "none",
      },
    }),
    prisma.categoryRule.deleteMany({ where: { categoryId: id } }),
    prisma.category.delete({ where: { id } }),
  ]);

  return NextResponse.json({ ok: true });
}
