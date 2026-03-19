# SeFotball.no

Finn ut hvilke barer i Oslo som viser en spesifikk fotballkamp.

## Teknologier

- **Frontend**: React + Vite
- **Backend**: Node.js + Express
- **Database**: PostgreSQL
- **Skraping**: Cheerio + Axios
- **Auth**: JWT

## Kom i gang

### 1. Forutsetninger

- Node.js 18+
- PostgreSQL 14+

### 2. Klon og installer avhengigheter

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 3. Opprett database

```sql
CREATE DATABASE sefotball;
```

### 4. Konfigurer miljøvariabler

```bash
cp .env.example .env
# Rediger .env med dine DB-verdier og en hemmelig JWT-nøkkel
```

### 5. Kjør seed-filen (schema + testdata + admin-bruker)

```bash
cd server
npm run seed
```

Dette oppretter tabellene og legger til:
- 5 eksempel-barer i Oslo
- 3 eksempel-kamper (Premier League, Champions League, Eliteserien)
- 1 admin-bruker: `admin` / `admin123` (endre passordet i `.env`)

### 6. Start backend

```bash
cd server
npm run dev        # med nodemon (hot reload)
# eller
npm start          # uten hot reload
```

Backend kjører på `http://localhost:3001`

### 7. Start frontend

```bash
cd client
npm run dev
```

Frontend kjører på `http://localhost:5173`

---

## Sider

| URL | Beskrivelse |
|-----|-------------|
| `/` | Offentlig forside – søk etter barer |
| `/admin/logg-inn` | Admin-innlogging |
| `/admin` | Admin-panel (krever innlogging) |

## API-oversikt

### Offentlige endepunkter

| Metode | Endepunkt | Beskrivelse |
|--------|-----------|-------------|
| GET | `/api/districts` | Unike bydeler fra bars-tabellen |
| GET | `/api/matches?date=&league=` | Kamper filtrert på dato/liga |
| GET | `/api/bars?matchId=&district=` | Barer som viser en kamp |

### Admin-endepunkter (krever JWT)

| Metode | Endepunkt | Beskrivelse |
|--------|-----------|-------------|
| POST | `/api/admin/login` | Logg inn, returner token |
| GET/POST/PUT/DELETE | `/api/admin/bars` | CRUD for barer |
| GET/POST/PUT/DELETE | `/api/admin/matches` | CRUD for kamper |
| GET/POST | `/api/admin/bar-matches` | Koblinger bar↔kamp |
| PATCH | `/api/admin/bar-matches/:id/confirm` | Bekreft en kobling |
| DELETE | `/api/admin/bar-matches/:id` | Slett kobling |
| POST | `/api/admin/scrape/:barId` | Skrap bar-nettside |

## Mappestruktur

```
/sefotball
  /client          ← React + Vite frontend
    /src
      /components
        /admin     ← Admin-panel-komponenter
      /pages
      /api         ← Axios-kall til backend
  /server          ← Express backend
    /routes        ← public.js, admin.js
    /middleware    ← auth.js (JWT)
    /scrapers      ← barScraper.js
    /db            ← pool.js, schema.sql, seed.js
  .env.example
  README.md
```

## Skraperen

Skraperen henter HTML fra en bars nettside og leter etter signaler:
- Lagnavnet til hjemmelaget
- Lagnavnet til bortelaget
- Liganavnet
- Datoen for kampen (norsk format `DD.MM.ÅÅÅÅ` eller ISO `ÅÅÅÅ-MM-DD`)

Hvis minst **2 av 4 signaler** finnes på siden, regnes det som et treff.
Alle skrapede koblinger legges til som **ubekreftede** og må bekreftes av admin.
