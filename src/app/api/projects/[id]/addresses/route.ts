import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });

  const projectId = parseInt(params.id);
  const addresses = await prisma.address.findMany({
    where: { projectId },
    include: { building: true },
    orderBy: { bouwnummer: "asc" },
  });
  return NextResponse.json(addresses);
}
