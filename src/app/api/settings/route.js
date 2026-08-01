import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  const settings = await prisma.settings.findUnique({ where: { id: "default" } });
  return NextResponse.json({
    classificationMode: settings?.classificationMode ?? "hybrid",
    hasApiKey: Boolean(settings?.openaiApiKey),
  });
}

export async function PUT(request) {
  const body = await request.json();
  const mode = body.classificationMode;
  const allowed = ["hybrid", "rules", "manual"];

  if (mode && !allowed.includes(mode)) {
    return NextResponse.json({ error: "Invalid classification mode." }, { status: 400 });
  }

  const data = {};
  if (mode) data.classificationMode = mode;
  if (body.openaiApiKey !== undefined) {
    data.openaiApiKey = body.openaiApiKey || null;
  }

  const settings = await prisma.settings.upsert({
    where: { id: "default" },
    update: data,
    create: {
      id: "default",
      classificationMode: mode || "hybrid",
      openaiApiKey: body.openaiApiKey || null,
    },
  });

  return NextResponse.json({
    classificationMode: settings.classificationMode,
    hasApiKey: Boolean(settings.openaiApiKey),
  });
}
