import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });

  const projectId = parseInt(params.id);
  const { addressId, serialNumber, meterType } = await req.json();

  if (!addressId || !serialNumber || !meterType) {
    return NextResponse.json({ error: "Alle velden zijn verplicht" }, { status: 400 });
  }

  const address = await prisma.address.findFirst({ where: { id: addressId, projectId } });
  if (!address) return NextResponse.json({ error: "Adres niet gevonden" }, { status: 404 });

  if (meterType === "energy") {
    const meter = await prisma.energyMeter.findFirst({ where: { projectId, serialNumber } });
    if (!meter) return NextResponse.json({ error: `Energiemeter "${serialNumber}" niet gevonden in dit project` }, { status: 404 });

    if (meter.linkedToAddressId && meter.linkedToAddressId !== addressId) {
      const linked = await prisma.address.findUnique({ where: { id: meter.linkedToAddressId } });
      return NextResponse.json({ error: `Deze meter is al gekoppeld aan bouwnummer ${linked?.bouwnummer || "onbekend"} / ${linked?.straatnaam || ""} ${linked?.huisnummer || ""}` }, { status: 409 });
    }

    // If address already has a different meter, only admin can replace
    if (address.energyMeterLinked && address.energyMeterLinked !== serialNumber) {
      if (user.role !== "ADMIN") {
        return NextResponse.json({ error: `Dit adres heeft al een energiemeter. Alleen een werkvoorbereider kan deze vervangen.` }, { status: 403 });
      }
      const oldMeter = await prisma.energyMeter.findFirst({ where: { projectId, serialNumber: address.energyMeterLinked } });
      if (oldMeter) await prisma.energyMeter.update({ where: { id: oldMeter.id }, data: { linkedToAddressId: null } });
    }

    await prisma.energyMeter.update({ where: { id: meter.id }, data: { linkedToAddressId: addressId } });
    await prisma.address.update({ where: { id: addressId }, data: { energyMeterLinked: serialNumber } });
    await prisma.scanLog.create({ data: { projectId, addressId, meterType: "ENERGY", serialNumber, action: address.energyMeterLinked ? "REPLACED" : "LINKED", userId: user.id } });
  } else {
    const meter = await prisma.waterMeter.findFirst({ where: { projectId, serialNumber } });
    if (!meter) return NextResponse.json({ error: `Watermeter "${serialNumber}" niet gevonden in dit project` }, { status: 404 });

    if (meter.linkedToAddressId && meter.linkedToAddressId !== addressId) {
      const linked = await prisma.address.findUnique({ where: { id: meter.linkedToAddressId } });
      return NextResponse.json({ error: `Deze meter is al gekoppeld aan bouwnummer ${linked?.bouwnummer || "onbekend"} / ${linked?.straatnaam || ""} ${linked?.huisnummer || ""}` }, { status: 409 });
    }

    if (address.waterMeterLinked && address.waterMeterLinked !== serialNumber) {
      if (user.role !== "ADMIN") {
        return NextResponse.json({ error: `Dit adres heeft al een watermeter. Alleen een werkvoorbereider kan deze vervangen.` }, { status: 403 });
      }
      const oldMeter = await prisma.waterMeter.findFirst({ where: { projectId, serialNumber: address.waterMeterLinked } });
      if (oldMeter) await prisma.waterMeter.update({ where: { id: oldMeter.id }, data: { linkedToAddressId: null } });
    }

    await prisma.waterMeter.update({ where: { id: meter.id }, data: { linkedToAddressId: addressId } });
    await prisma.address.update({ where: { id: addressId }, data: { waterMeterLinked: serialNumber } });
    await prisma.scanLog.create({ data: { projectId, addressId, meterType: "WATER", serialNumber, action: address.waterMeterLinked ? "REPLACED" : "LINKED", userId: user.id } });
  }

  return NextResponse.json({ success: true, serialNumber });
}
