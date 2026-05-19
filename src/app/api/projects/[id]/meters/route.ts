import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

// GET available meters
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });

  const projectId = parseInt(params.id);
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "energy";

  if (type === "energy") {
    const meters = await prisma.energyMeter.findMany({
      where: { projectId, linkedToAddressId: null },
    });
    return NextResponse.json(meters);
  } else {
    const meters = await prisma.waterMeter.findMany({
      where: { projectId, linkedToAddressId: null },
    });
    return NextResponse.json(meters);
  }
}

// POST add manual meter or generate range
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });

  const projectId = parseInt(params.id);
  const body = await req.json();

  // Generate range
  if (body.action === "generateRange") {
    if (user.role !== "ADMIN") return NextResponse.json({ error: "Geen toegang" }, { status: 403 });

    const { meterType, startSerial, endSerial } = body;
    const start = BigInt(startSerial);
    const end = BigInt(endSerial);

    if (end < start) return NextResponse.json({ error: "Laatste nummer moet groter zijn dan eerste" }, { status: 400 });
    if (end - start > BigInt(10000)) return NextResponse.json({ error: "Maximaal 10.000 meters per keer" }, { status: 400 });

    const existingMeters = meterType === "energy"
      ? await prisma.energyMeter.findMany({ where: { projectId }, select: { serialNumber: true } })
      : await prisma.waterMeter.findMany({ where: { projectId }, select: { serialNumber: true } });
    const existingSerials = new Set(existingMeters.map(m => m.serialNumber));

    const newMeters: Array<{ projectId: number; meterCode: string; serialNumber: string; manuallyAdded: boolean; addedBy: number }> = [];
    for (let i = start; i <= end; i++) {
      const serial = i.toString().padStart(startSerial.length, "0");
      if (!existingSerials.has(serial)) {
        newMeters.push({ projectId, meterCode: serial, serialNumber: serial, manuallyAdded: false, addedBy: user.id });
      }
    }

    if (newMeters.length === 0) return NextResponse.json({ error: "Alle nummers bestaan al" }, { status: 400 });

    if (meterType === "energy") {
      await prisma.energyMeter.createMany({ data: newMeters });
    } else {
      await prisma.waterMeter.createMany({ data: newMeters });
    }

    return NextResponse.json({ success: true, created: newMeters.length, skipped: Number(end - start + BigInt(1)) - newMeters.length });
  }

  // Add single meter
  const { meterType, serialNumber } = body;
  if (!serialNumber) return NextResponse.json({ error: "Serienummer is verplicht" }, { status: 400 });

  if (meterType === "energy") {
    const existing = await prisma.energyMeter.findFirst({ where: { projectId, serialNumber } });
    if (existing) return NextResponse.json({ error: `Energiemeter "${serialNumber}" bestaat al` }, { status: 409 });
    await prisma.energyMeter.create({ data: { projectId, meterCode: serialNumber, serialNumber, manuallyAdded: true, addedBy: user.id } });
  } else {
    const existing = await prisma.waterMeter.findFirst({ where: { projectId, serialNumber } });
    if (existing) return NextResponse.json({ error: `Watermeter "${serialNumber}" bestaat al` }, { status: 409 });
    await prisma.waterMeter.create({ data: { projectId, meterCode: serialNumber, serialNumber, manuallyAdded: true, addedBy: user.id } });
  }

  return NextResponse.json({ success: true, serialNumber });
}
