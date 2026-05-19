import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });

  const projects = await prisma.project.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(projects);
}

export async function POST(req: NextRequest) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Geen toegang" }, { status: 403 });

  const { name } = await req.json();
  if (!name) return NextResponse.json({ error: "Naam is verplicht" }, { status: 400 });

  const project = await prisma.project.create({ data: { name, createdBy: user.id } });
  return NextResponse.json(project);
}
