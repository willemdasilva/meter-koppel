# Meter Koppel

Een mobile-first webapp voor het koppelen van energie- en watermeters aan woningen op de bouwplaats.

## Functies

- **Excel import** — Upload een Excel-bestand met adressen (tabblad "Adresgegevens")
- **Meterreeksen genereren** — Voeg automatisch reeksen serienummers toe
- **QR-code / barcode scanner** — Scan meters met de telefooncamera
- **Handmatige selectie** — Kies meters uit een zoekbare lijst
- **Dubbele-meter-preventie** — Eén meter kan maar aan één woning gekoppeld worden
- **Excel export** — Download de meterlijst met alle koppelingen
- **Rolgebaseerd** — Werkvoorbereider (admin) en Monteur (field user)

## Technische Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **Prisma ORM**
- **PostgreSQL** (Supabase)
- **html5-qrcode** (scanner)
- **xlsx** (Excel import/export)

## Snelstart

### 1. Code downloaden

Download de code als ZIP of clone de repository:

```bash
git clone https://github.com/jouw-gebruikersnaam/meter-koppel.git
cd meter-koppel
```

### 2. Dependencies installeren

```bash
npm install
```

### 3. Supabase project aanmaken

1. Ga naar [supabase.com](https://supabase.com) en maak een gratis account
2. Klik **New Project**
3. Kies een naam en wachtwoord
4. Wacht tot het project klaar is
5. Ga naar **Settings → Database**
6. Kopieer de **Connection string** (URI)

### 4. Environment variables instellen

Kopieer het voorbeeldbestand:

```bash
cp .env.example .env
```

Vul de waarden in:

```env
DATABASE_URL="postgresql://postgres:JOUW-WACHTWOORD@db.JOUW-PROJECT.supabase.co:5432/postgres"
DIRECT_URL="postgresql://postgres:JOUW-WACHTWOORD@db.JOUW-PROJECT.supabase.co:5432/postgres"
JWT_SECRET="een-willekeurige-lange-string"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

**Tip:** Genereer een JWT secret met:
```bash
openssl rand -base64 32
```

### 5. Database klaarzetten

```bash
npx prisma generate
npx prisma migrate deploy
```

Of als je geen migraties hebt:
```bash
npx prisma db push
```

### 6. App lokaal testen

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in je browser.

### 7. Eerste gebruiker aanmaken

1. Open de app in je browser
2. Klik "Registreren"
3. Vul je gegevens in
4. Kies rol: **Werkvoorbereider** (admin) of **Monteur**

### 8. Build testen

```bash
npm run build
npm start
```

## Deployen naar Vercel

### 1. Code naar GitHub uploaden

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/jouw-gebruikersnaam/meter-koppel.git
git push -u origin main
```

### 2. Vercel koppelen

1. Ga naar [vercel.com](https://vercel.com) en log in met GitHub
2. Klik **Import Project**
3. Selecteer je `meter-koppel` repository
4. Vercel detecteert automatisch dat het een Next.js project is

### 3. Environment variables invullen

In Vercel, ga naar **Settings → Environment Variables** en voeg toe:

| Variable | Waarde |
|----------|--------|
| `DATABASE_URL` | Je Supabase connection string |
| `DIRECT_URL` | Zelfde als DATABASE_URL |
| `JWT_SECRET` | Je geheime sleutel |
| `NEXT_PUBLIC_APP_URL` | Je Vercel URL (bijv. https://meter-koppel.vercel.app) |

### 4. Deploy

Klik **Deploy**. Vercel bouwt en publiceert de app automatisch.

### 5. Database migratie op productie

Na de eerste deploy, run in je terminal:

```bash
npx prisma migrate deploy
```

Of gebruik de Vercel CLI:
```bash
vercel env pull .env.local
npx prisma migrate deploy
```

## Projectstructuur

```
meter-koppel/
├── prisma/
│   └── schema.prisma      ← Database schema
├── src/
│   ├── app/
│   │   ├── api/           ← API routes
│   │   │   ├── auth/      ← Login/register/logout
│   │   │   ├── projects/  ← CRUD + import/export
│   │   │   └── extract-serial-from-url/
│   │   ├── login/         ← Login pagina
│   │   ├── projects/      ← Project overzicht
│   │   └── page.tsx       ← Homepage (redirect)
│   └── lib/
│       ├── auth.ts        ← JWT authenticatie
│       └── prisma.ts      ← Database client
├── .env.example           ← Voorbeeld environment variables
├── package.json
├── tailwind.config.ts
└── README.md
```

## Gebruikersrollen

| Rol | Kan |
|-----|-----|
| **Werkvoorbereider** (ADMIN) | Projecten aanmaken, Excel importeren/exporteren, meterreeksen genereren, koppelingen beheren |
| **Monteur** (MONTEUR) | Meters scannen, handmatig selecteren, meters toevoegen, koppelingen maken |

## API Endpoints

| Methode | Pad | Beschrijving |
|---------|-----|-------------|
| POST | `/api/auth/login` | Inloggen |
| POST | `/api/auth/register` | Registreren |
| GET | `/api/auth/me` | Huidige gebruiker |
| DELETE | `/api/auth/me` | Uitloggen |
| GET | `/api/projects` | Alle projecten |
| POST | `/api/projects` | Project aanmaken |
| GET | `/api/projects/[id]` | Project details + stats |
| DELETE | `/api/projects/[id]` | Project verwijderen |
| GET | `/api/projects/[id]/addresses` | Adressen van project |
| POST | `/api/projects/[id]/import` | Excel importeren |
| GET | `/api/projects/[id]/export` | Excel exporteren |
| GET | `/api/projects/[id]/meters?type=energy` | Beschikbare meters |
| POST | `/api/projects/[id]/meters` | Meter toevoegen / reeks genereren |
| POST | `/api/projects/[id]/link` | Meter koppelen aan adres |
| POST | `/api/extract-serial-from-url` | Serienummer uit URL halen |

## Veelgestelde vragen

**Kan ik de app gratis hosten?**
Ja. Vercel (Hobby plan) en Supabase (Free tier) zijn beide gratis voor kleine projecten.

**Moet ik SSL configureren?**
Nee. Vercel regelt automatisch HTTPS. Supabase gebruikt standaard SSL.

**Werkt de scanner op alle telefoons?**
De scanner werkt op moderne smartphones met Chrome, Safari of Firefox. HTTPS is vereist voor cameratoegang.

**Kan ik de database later migreren?**
Ja. Prisma werkt met elke PostgreSQL database. Verander alleen de `DATABASE_URL`.
