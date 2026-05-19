import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });

  const id = parseInt(params.id);
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return NextResponse.json({ error: "Project niet gevonden" }, { status: 404 });

  // Get stats
  const addresses = await prisma.address.findMany({ where: { projectId: id } });
  const total = addresses.length;
  const fullyLinked = addresses.filter(a => a.energyMeterLinked && a.waterMeterLinked).length;
  const partiallyLinked = addresses.filter(a => (a.energyMeterLinked || a.waterMeterLinked) && !(a.energyMeterLinked && a.waterMeterLinked)).length;
  const notLinked = addresses.filter(a => !a.energyMeterLinked && !a.waterMeterLinked).length;

  const buildings = await prisma.building.findMany({ where: { projectId: id } });
  const energyMeters = await prisma.energyMeter.findMany({ where: { projectId: id } });
  const waterMeters = await prisma.waterMeter.findMany({ where: { projectId: id } });

  return NextResponse.json({
    ...project,
    stats: { total, fullyLinked, partiallyLinked, notLinked },
    buildings,
    energyMetersCount: energyMeters.length,
    energyLinked: energyMeters.filter(m => m.linkedToAddressId).length,
    waterMetersCount: waterMeters.length,
    waterLinked: waterMeters.filter(m => m.linkedToAddressId).length,
  });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Geen toegang" }, { status: 403 });

  const id = parseInt(params.id);
  await prisma.project.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
