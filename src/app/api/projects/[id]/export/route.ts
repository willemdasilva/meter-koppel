import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import * as XLSX from "xlsx";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Geen toegang" }, { status: 403 });

  const projectId = parseInt(params.id);
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) return NextResponse.json({ error: "Project niet gevonden" }, { status: 404 });

  const addresses = await prisma.address.findMany({ where: { projectId }, include: { building: true } });
  const energyMeters = await prisma.energyMeter.findMany({ where: { projectId } });
  const waterMeters = await prisma.waterMeter.findMany({ where: { projectId } });

  const addressRows = addresses.map(addr => ({
    Gebouw: addr.building.name,
    Bouwnummer: addr.bouwnummer,
    Straatnaam: addr.straatnaam,
    Huisnummer: addr.huisnummer,
    Postcode: addr.postcode,
    Plaatsnaam: addr.plaatsnaam,
    Energiemeter: addr.energyMeterLinked || "",
    Warmtapwatermeter: addr.waterMeterLinked || "",
  }));

  const energyRows = energyMeters.map(m => ({ Serienummer: m.serialNumber, Status: m.linkedToAddressId ? "Gekoppeld" : "Beschikbaar" }));
  const waterRows = waterMeters.map(m => ({ Serienummer: m.serialNumber, Status: m.linkedToAddressId ? "Gekoppeld" : "Beschikbaar" }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(addressRows), "Adresgegevens");
  if (energyRows.length > 0) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(energyRows), "Energiemeters");
  if (waterRows.length > 0) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(waterRows), "Watermeters");

  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Invulbladmeterlijst_${project.name}.xlsx"`,
    },
  });
}
