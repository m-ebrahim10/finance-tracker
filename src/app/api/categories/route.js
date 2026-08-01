import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const COLORS = ["#0f172a", "#10b981", "#f43f5e", "#6366f1", "#f59e0b", "#06b6d4"];

export async function GET() {
  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json({ categories });
}

export async function POST(request) {
  const body = await request.json();
  const name = body?.name?.trim();
  if (!name) {
    return NextResponse.json({ error: "name is required." }, { status: 400 });
  }

  const count = await prisma.category.count();
  try {
    const category = await prisma.category.create({
      data: {
        name,
        color: body.color || COLORS[count % COLORS.length],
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
