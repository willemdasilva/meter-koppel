-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'MONTEUR');
CREATE TYPE "MeterType" AS ENUM ('ENERGY', 'WATER');
CREATE TYPE "ScanAction" AS ENUM ('LINKED', 'UNLINKED', 'REPLACED');

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'MONTEUR',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Project" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "createdBy" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Building" (
    "id" SERIAL NOT NULL,
    "projectId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Building_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Address" (
    "id" SERIAL NOT NULL,
    "projectId" INTEGER NOT NULL,
    "buildingId" INTEGER NOT NULL,
    "bouwnummer" TEXT NOT NULL,
    "straatnaam" TEXT NOT NULL,
    "huisnummer" TEXT NOT NULL,
    "postcode" TEXT NOT NULL,
    "plaatsnaam" TEXT NOT NULL,
    "energyMeterLinked" TEXT,
    "waterMeterLinked" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Address_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EnergyMeter" (
    "id" SERIAL NOT NULL,
    "projectId" INTEGER NOT NULL,
    "meterCode" TEXT NOT NULL,
    "serialNumber" TEXT NOT NULL,
    "linkedToAddressId" INTEGER,
    "manuallyAdded" BOOLEAN NOT NULL DEFAULT false,
    "addedBy" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EnergyMeter_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WaterMeter" (
    "id" SERIAL NOT NULL,
    "projectId" INTEGER NOT NULL,
    "meterCode" TEXT NOT NULL,
    "serialNumber" TEXT NOT NULL,
    "linkedToAddressId" INTEGER,
    "manuallyAdded" BOOLEAN NOT NULL DEFAULT false,
    "addedBy" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WaterMeter_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ScanLog" (
    "id" SERIAL NOT NULL,
    "projectId" INTEGER NOT NULL,
    "addressId" INTEGER NOT NULL,
    "meterType" "MeterType" NOT NULL,
    "serialNumber" TEXT NOT NULL,
    "action" "ScanAction" NOT NULL,
    "userId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ScanLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Building" ADD CONSTRAINT "Building_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Address" ADD CONSTRAINT "Address_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Address" ADD CONSTRAINT "Address_buildingId_fkey" FOREIGN KEY ("buildingId") REFERENCES "Building"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EnergyMeter" ADD CONSTRAINT "EnergyMeter_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WaterMeter" ADD CONSTRAINT "WaterMeter_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ScanLog" ADD CONSTRAINT "ScanLog_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ScanLog" ADD CONSTRAINT "ScanLog_addressId_fkey" FOREIGN KEY ("addressId") REFERENCES "Address"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ScanLog" ADD CONSTRAINT "ScanLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
