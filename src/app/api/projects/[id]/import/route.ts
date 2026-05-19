import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import * as XLSX from "xlsx";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Niet ingelogd" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Geen toegang" }, { status: 403 });

  const projectId = parseInt(params.id);
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) return NextResponse.json({ error: "Project niet gevonden" }, { status: 404 });

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    if (!file) return NextResponse.json({ error: "Geen bestand geüpload" }, { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });

    if (!workbook.SheetNames.includes("Adresgegevens")) {
      return NextResponse.json({ error: 'Tabblad "Adresgegevens" ontbreekt' }, { status: 400 });
    }

    const addressSheet = XLSX.utils.sheet_to_json<any>(workbook.Sheets["Adresgegevens"]);
    if (addressSheet.length === 0) {
      return NextResponse.json({ error: "Geen adressen gevonden" }, { status: 400 });
    }

    // Get existing buildings
    const existingBuildings = await prisma.building.findMany({ where: { projectId } });
    const buildingMap: Record<string, number> = {};
    for (const b of existingBuildings) buildingMap[b.name] = b.id;

    // Extract unique buildings
    const buildingNames = Array.from(new Set(addressSheet.map((row: any) => String(row.Gebouw || "Onbekend"))));
    for (const name of buildingNames) {
      if (!buildingMap[name]) {
        const building = await prisma.building.create({ data: { projectId, name } });
        buildingMap[name] = building.id;
      }
    }

    // Create addresses
    const addressData = addressSheet.map((row: any) => ({
      projectId,
      buildingId: buildingMap[String(row.Gebouw || "Onbekend")],
      bouwnummer: String(row.Bouwnummer || ""),
      straatnaam: String(row.Straatnaam || ""),
      huisnummer: String(row.Huisnummer || ""),
      postcode: String(row.Postcode || ""),
      plaatsnaam: String(row.Plaatsnaam || ""),
    }));

    await prisma.address.createMany({ data: addressData });

    return NextResponse.json({
      success: true,
      summary: { addresses: addressData.length, buildings: buildingNames.length },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Import mislukt" }, { status: 500 });
  }
}
