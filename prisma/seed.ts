// Seeds the catalogue with a realistic starting point for a Shirdi travel agency.
// Idempotent: re-running updates catalogue rows by slug and never touches bookings.
//
// IMPORTANT — everything here is SAMPLE data to be reviewed by the agency:
// rates, fares, distances, drive times, vehicle registrations, driver records
// and the company contact details are placeholders, editable from /admin.
import { PrismaClient, type DestinationCategory, type PackageType, type RouteKind } from "@prisma/client";
import bcrypt from "bcryptjs";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { DESTINATION_PHOTOS, PACKAGE_COVERS } from "./photos";

const db = new PrismaClient();

// Load .env when run directly (tsx does not do this by itself).
const envFile = path.join(__dirname, "..", ".env");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)="?(.*?)"?\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
  }
}

type Dest = {
  slug: string;
  name: string;
  category: DestinationCategory;
  tagline: string;
  description: string;
  address?: string;
  lat: number;
  lng: number;
  km: number;
  mins: number;
  visit: number;
  bestTime?: string;
  motif: string;
  palette: string;
  attraction?: boolean;
  featured?: boolean;
};

const destinations: Dest[] = [
  {
    slug: "shirdi",
    name: "Shirdi Sai Baba Temple",
    category: "TEMPLE",
    tagline: "The Samadhi Mandir, heart of Shirdi",
    description:
      "The Samadhi Mandir holds the marble samadhi of Sai Baba and is the reason millions travel to Shirdi every year. The day runs to the rhythm of four aartis — Kakad at dawn, Madhyan at noon, Dhoop at sunset and Shej at night. Darshan queues are shortest on weekday afternoons; Thursdays, weekends and festival days are the busiest. Mobile phones and footwear are deposited at the counters outside the complex.",
    address: "Sai Baba Samadhi Mandir, Shirdi, Maharashtra 423109",
    lat: 19.7662,
    lng: 74.477,
    km: 0,
    mins: 0,
    visit: 150,
    bestTime: "Open all year. October to March is the most comfortable.",
    motif: "samadhi",
    palette: "saffron",
    featured: true,
  },
  {
    slug: "dwarkamai-chavadi",
    name: "Dwarkamai & Chavadi",
    category: "TEMPLE",
    tagline: "The mosque where Baba lived for sixty years",
    description:
      "Dwarkamai is the old mosque Sai Baba made his home. The dhuni — the sacred fire he lit — still burns here, and its ash is given to devotees as udi. A few steps away is Chavadi, where Baba slept on alternate nights; the Thursday palkhi procession still travels between the two.",
    lat: 19.7668,
    lng: 74.4779,
    km: 0.5,
    mins: 5,
    visit: 45,
    motif: "shrine",
    palette: "dawn",
  },
  {
    slug: "lendi-baug-gurusthan",
    name: "Lendi Baug & Gurusthan",
    category: "TEMPLE",
    tagline: "Baba's garden and the neem tree",
    description:
      "Gurusthan marks the neem tree under which Sai Baba was first seen as a young ascetic. Lendi Baug is the garden he watered himself every day; the Nanda Deep lamp he lit there is kept burning in a marble shrine.",
    lat: 19.7665,
    lng: 74.4762,
    km: 0.3,
    mins: 5,
    visit: 30,
    motif: "garden",
    palette: "forest",
  },
  {
    slug: "khandoba-mandir",
    name: "Khandoba Mandir",
    category: "TEMPLE",
    tagline: "Where Baba was first greeted “Aao Sai”",
    description:
      "This small temple on the main road is where the priest Mhalsapati welcomed the young fakir with the words “Aao Sai” — the name that stayed. It is a quiet stop, usually visited at the start of a Shirdi darshan.",
    lat: 19.7631,
    lng: 74.4748,
    km: 1,
    mins: 5,
    visit: 20,
    motif: "shrine",
    palette: "saffron",
  },
  {
    slug: "shani-shingnapur",
    name: "Shani Shingnapur",
    category: "TEMPLE",
    tagline: "The village with no doors",
    description:
      "Shani Shingnapur is home to a self-manifested black stone worshipped as Lord Shani, standing open to the sky on a simple platform. The village is famous for houses built without doors or locks, on the belief that Shani protects it from theft. Saturdays and Amavasya draw the largest crowds; most visitors pair it with Shirdi as a half-day trip.",
    address: "Shani Shingnapur, Nevasa, Ahilyanagar district, Maharashtra 414105",
    lat: 19.3812,
    lng: 74.8497,
    km: 72,
    mins: 95,
    visit: 60,
    bestTime: "All year. Saturdays are crowded.",
    motif: "shrine",
    palette: "dusk",
    featured: true,
  },
  {
    slug: "trimbakeshwar",
    name: "Trimbakeshwar Temple",
    category: "TEMPLE",
    tagline: "Jyotirlinga at the source of the Godavari",
    description:
      "One of the twelve Jyotirlingas, Trimbakeshwar sits at the foot of the Brahmagiri hills where the Godavari rises. The black-basalt temple was built by the Peshwas in the 18th century; its linga uniquely carries three faces representing Brahma, Vishnu and Shiva. Many families come for Narayan Nagbali and Kalsarpa rituals, which need advance arrangement with the temple priests.",
    address: "Trimbak, Nashik district, Maharashtra 422212",
    lat: 19.9322,
    lng: 73.5307,
    km: 118,
    mins: 170,
    visit: 120,
    bestTime: "October to March. Shravan Mondays are very busy.",
    motif: "shikhara",
    palette: "forest",
    featured: true,
  },
  {
    slug: "nashik",
    name: "Nashik",
    category: "CITY",
    tagline: "Temple town on the Godavari",
    description:
      "Nashik is one of the four Kumbh Mela cities and the gateway to Trimbakeshwar. Its old quarter along the Godavari is dense with temples and ghats, while the hills around the city are India's best-known vineyards.",
    lat: 19.9975,
    lng: 73.7898,
    km: 90,
    mins: 125,
    visit: 180,
    bestTime: "October to March",
    motif: "ghat",
    palette: "dawn",
  },
  {
    slug: "panchavati",
    name: "Panchavati & Ramkund",
    category: "TEMPLE",
    tagline: "Ramayana sites on the Godavari ghats",
    description:
      "Panchavati is where Lord Rama, Sita and Lakshmana are believed to have lived during their exile. Within walking distance are Ramkund, the bathing tank on the Godavari; the black-stone Kalaram Temple; and Sita Gufa, a narrow cave shrine. Allow two unhurried hours on foot.",
    address: "Panchavati, Nashik, Maharashtra 422003",
    lat: 20.0072,
    lng: 73.7922,
    km: 92,
    mins: 130,
    visit: 120,
    motif: "ghat",
    palette: "saffron",
    featured: true,
  },
  {
    slug: "saptashrungi-gad",
    name: "Saptashrungi Gad",
    category: "TEMPLE",
    tagline: "Hill shrine of the eighteen-armed Devi",
    description:
      "Saptashrungi Devi is one of Maharashtra's three and a half Shakti Peethas. The goddess is carved into the rock face high among seven peaks near Vani. Pilgrims climb around 500 steps or take the funicular trolley from the base. The ghat road and the views over the Sahyadris make this a full, rewarding day out of Shirdi.",
    address: "Saptashrungi Gad, Vani, Nashik district, Maharashtra 422215",
    lat: 20.3903,
    lng: 73.9086,
    km: 138,
    mins: 200,
    visit: 150,
    bestTime: "September to March. Navratri is the main festival.",
    motif: "hilltemple",
    palette: "dusk",
  },
  {
    slug: "bhandardara",
    name: "Bhandardara",
    category: "NATURE",
    tagline: "Lakeside hill station in the Sahyadris",
    description:
      "Bhandardara is a quiet hill retreat built around Arthur Lake and the century-old Wilson Dam. In the monsoon the Umbrella Falls and Randha Falls are in full flow and the hills turn deep green; in winter the lake is calm and clear. Mount Kalsubai, the highest peak in Maharashtra, rises just behind the village.",
    address: "Bhandardara, Akole, Ahilyanagar district, Maharashtra 422604",
    lat: 19.5446,
    lng: 73.755,
    km: 108,
    mins: 170,
    visit: 240,
    bestTime: "July to February",
    motif: "lake",
    palette: "lagoon",
    featured: true,
  },
  {
    slug: "ellora-caves",
    name: "Ellora Caves",
    category: "HERITAGE",
    tagline: "Rock-cut temples of three faiths",
    description:
      "A UNESCO World Heritage Site, Ellora is a two-kilometre line of 34 Buddhist, Hindu and Jain caves cut into a basalt cliff between the 6th and 10th centuries. Its centrepiece, the Kailasa Temple (Cave 16), was carved top-down from a single rock and remains the largest monolithic structure in the world. The caves are closed on Tuesdays.",
    address: "Ellora, Chhatrapati Sambhajinagar district, Maharashtra 431102",
    lat: 20.0258,
    lng: 75.178,
    km: 102,
    mins: 150,
    visit: 180,
    bestTime: "October to March. Closed on Tuesdays.",
    motif: "caves",
    palette: "sandstone",
    featured: true,
  },
  {
    slug: "grishneshwar",
    name: "Grishneshwar Temple",
    category: "TEMPLE",
    tagline: "The twelfth Jyotirlinga, beside Ellora",
    description:
      "Grishneshwar is counted as the last of the twelve Jyotirlingas. The present red-stone temple was rebuilt by Ahilyabai Holkar in the 18th century and stands barely a kilometre from the Ellora Caves. Men enter the sanctum bare-chested, following temple custom.",
    address: "Verul, Chhatrapati Sambhajinagar district, Maharashtra 431102",
    lat: 20.0249,
    lng: 75.1699,
    km: 101,
    mins: 150,
    visit: 60,
    motif: "shikhara",
    palette: "sandstone",
    featured: true,
  },
  {
    slug: "daulatabad-fort",
    name: "Daulatabad Fort",
    category: "HERITAGE",
    tagline: "The hill fortress of Devagiri",
    description:
      "Rising from a 200-metre conical hill, Daulatabad was the Yadava capital Devagiri and briefly the capital of the Delhi Sultanate. Its defences — a moat, a pitch-dark spiral passage and sheer scarped rock — made it one of the hardest forts in India to take. The climb to the top takes about an hour.",
    lat: 19.9427,
    lng: 75.2132,
    km: 112,
    mins: 160,
    visit: 120,
    bestTime: "October to February; start early to avoid the heat.",
    motif: "fort",
    palette: "sandstone",
  },
  {
    slug: "bibi-ka-maqbara",
    name: "Bibi Ka Maqbara",
    category: "HERITAGE",
    tagline: "The Taj of the Deccan",
    description:
      "Built in 1660 in memory of Aurangzeb's wife Dilras Banu Begum, Bibi Ka Maqbara closely follows the plan of the Taj Mahal, with a marble dome, four minarets and a charbagh garden. It is at its best in the late-afternoon light.",
    lat: 19.9015,
    lng: 75.3203,
    km: 122,
    mins: 170,
    visit: 60,
    motif: "maqbara",
    palette: "dawn",
  },
  {
    slug: "chhatrapati-sambhajinagar",
    name: "Chhatrapati Sambhajinagar (Aurangabad)",
    category: "CITY",
    tagline: "Gateway to Ajanta and Ellora",
    description:
      "The city formerly known as Aurangabad is the base for the Ajanta and Ellora caves. Within the city are Bibi Ka Maqbara, the Panchakki water mill and the Aurangabad Caves; Daulatabad Fort is on the way to Ellora.",
    lat: 19.8762,
    lng: 75.3433,
    km: 125,
    mins: 165,
    visit: 240,
    bestTime: "October to March",
    motif: "maqbara",
    palette: "dusk",
  },
  {
    slug: "ajanta-caves",
    name: "Ajanta Caves",
    category: "HERITAGE",
    tagline: "Two-thousand-year-old Buddhist murals",
    description:
      "Thirty rock-cut Buddhist caves line a horseshoe gorge of the Waghur river. Their murals and sculptures, painted between the 2nd century BCE and the 6th century CE, are among the finest surviving examples of ancient Indian art. Private vehicles stop at the T-junction; a shuttle bus covers the last four kilometres. The caves are closed on Mondays.",
    address: "Ajanta, Chhatrapati Sambhajinagar district, Maharashtra 431117",
    lat: 20.5519,
    lng: 75.7033,
    km: 215,
    mins: 300,
    visit: 240,
    bestTime: "October to March. Closed on Mondays.",
    motif: "caves",
    palette: "forest",
  },
  {
    slug: "bhimashankar",
    name: "Bhimashankar Temple",
    category: "TEMPLE",
    tagline: "Jyotirlinga in a Sahyadri forest",
    description:
      "Bhimashankar is a Jyotirlinga set deep inside a wildlife sanctuary on the crest of the Sahyadris, at the source of the Bhima river. The Nagara-style temple is reached by a flight of steps down from the car park. Mist and rain are common from June to September.",
    address: "Bhimashankar, Pune district, Maharashtra 410509",
    lat: 19.072,
    lng: 73.5357,
    km: 215,
    mins: 330,
    visit: 120,
    bestTime: "October to February",
    motif: "hilltemple",
    palette: "forest",
  },
  // ── Cities and transport hubs (route endpoints, not listed as attractions) ──
  { slug: "pune", name: "Pune", category: "CITY", tagline: "", description: "", lat: 18.5204, lng: 73.8567, km: 187, mins: 270, visit: 0, motif: "city", palette: "dusk", attraction: false },
  { slug: "mumbai", name: "Mumbai", category: "CITY", tagline: "", description: "", lat: 19.076, lng: 72.8777, km: 245, mins: 330, visit: 0, motif: "city", palette: "lagoon", attraction: false },
  { slug: "shirdi-airport", name: "Shirdi Airport (SAG)", category: "AIRPORT", tagline: "", description: "", lat: 19.6886, lng: 74.3789, km: 15, mins: 25, visit: 0, motif: "airport", palette: "lagoon", attraction: false },
  { slug: "nashik-airport", name: "Nashik Airport (Ozar)", category: "AIRPORT", tagline: "", description: "", lat: 20.1191, lng: 73.9129, km: 85, mins: 120, visit: 0, motif: "airport", palette: "dawn", attraction: false },
  { slug: "sambhajinagar-airport", name: "Chhatrapati Sambhajinagar Airport", category: "AIRPORT", tagline: "", description: "", lat: 19.8627, lng: 75.3981, km: 130, mins: 170, visit: 0, motif: "airport", palette: "dusk", attraction: false },
  { slug: "pune-airport", name: "Pune Airport", category: "AIRPORT", tagline: "", description: "", lat: 18.5793, lng: 73.9089, km: 185, mins: 260, visit: 0, motif: "airport", palette: "saffron", attraction: false },
  { slug: "mumbai-airport", name: "Mumbai Airport (T2)", category: "AIRPORT", tagline: "", description: "", lat: 19.0974, lng: 72.8745, km: 240, mins: 320, visit: 0, motif: "airport", palette: "lagoon", attraction: false },
  { slug: "sainagar-shirdi-station", name: "Sainagar Shirdi Railway Station", category: "RAILWAY", tagline: "", description: "", lat: 19.7462, lng: 74.4625, km: 3, mins: 10, visit: 0, motif: "station", palette: "saffron", attraction: false },
  { slug: "kopargaon-station", name: "Kopargaon Railway Station", category: "RAILWAY", tagline: "", description: "", lat: 19.8837, lng: 74.4772, km: 16, mins: 25, visit: 0, motif: "station", palette: "dawn", attraction: false },
  { slug: "manmad-junction", name: "Manmad Junction", category: "RAILWAY", tagline: "", description: "", lat: 20.2513, lng: 74.4372, km: 60, mins: 80, visit: 0, motif: "station", palette: "dusk", attraction: false },
];

const categories = [
  { slug: "economy", name: "Economy", description: "Compact AC hatchback for couples and small families on a budget.", exampleModels: "WagonR, Swift or similar", seats: 4, luggage: 2, artKey: "hatchback", perKmRate: 11, oneWayPerKmRate: 15, driverAllowancePerDay: 300, extraHourRate: 120, waitingChargePerHour: 100, tollFactor: 1 },
  { slug: "sedan", name: "Sedan", description: "Comfortable AC sedan with a full boot — our most booked car.", exampleModels: "Swift Dzire, Etios or similar", seats: 4, luggage: 3, artKey: "sedan", perKmRate: 12, oneWayPerKmRate: 17, driverAllowancePerDay: 300, extraHourRate: 150, waitingChargePerHour: 120, tollFactor: 1 },
  { slug: "suv", name: "SUV", description: "Six-seater MUV for families travelling together.", exampleModels: "Ertiga, Carens or similar", seats: 6, luggage: 3, artKey: "suv", perKmRate: 15, oneWayPerKmRate: 21, driverAllowancePerDay: 400, extraHourRate: 200, waitingChargePerHour: 150, tollFactor: 1 },
  { slug: "premium-suv", name: "Premium SUV", description: "Spacious captain-seat SUV for long highway journeys.", exampleModels: "Innova Crysta or similar", seats: 7, luggage: 4, artKey: "premium", perKmRate: 18, oneWayPerKmRate: 25, driverAllowancePerDay: 400, extraHourRate: 250, waitingChargePerHour: 200, tollFactor: 1 },
  { slug: "luxury", name: "Luxury", description: "Premium vehicles with senior chauffeurs for VIP and wedding travel.", exampleModels: "Fortuner, Innova Hycross or similar", seats: 6, luggage: 4, artKey: "luxury", perKmRate: 32, oneWayPerKmRate: 42, driverAllowancePerDay: 500, extraHourRate: 400, waitingChargePerHour: 300, tollFactor: 1 },
  { slug: "tempo-traveller", name: "Tempo Traveller", description: "Push-back seats and overhead luggage racks for groups and yatra parties.", exampleModels: "Force Traveller 13 / 17 seater", seats: 17, luggage: 12, artKey: "van", perKmRate: 26, oneWayPerKmRate: 34, driverAllowancePerDay: 600, extraHourRate: 350, waitingChargePerHour: 250, tollFactor: 1.6 },
];
const CAT_ORDER = categories.map((c) => c.slug);

// Registration numbers and driver records are placeholders.
const vehicles = [
  { name: "Maruti WagonR", category: "economy", reg: "MH 17 XX 0001", seats: 4, luggage: 2, fuel: "CNG", features: ["AC", "Music system", "Phone charger"] },
  { name: "Maruti Swift Dzire", category: "sedan", reg: "MH 17 XX 0002", seats: 4, luggage: 3, fuel: "Diesel", features: ["AC", "Music system", "Phone charger", "Boot space"] },
  { name: "Maruti Swift Dzire", category: "sedan", reg: "MH 17 XX 0003", seats: 4, luggage: 3, fuel: "CNG", features: ["AC", "Music system", "Phone charger", "Boot space"] },
  { name: "Maruti Ertiga", category: "suv", reg: "MH 17 XX 0004", seats: 6, luggage: 3, fuel: "Diesel", features: ["AC", "Rear AC vents", "Music system", "Phone charger"] },
  { name: "Maruti Ertiga", category: "suv", reg: "MH 17 XX 0005", seats: 6, luggage: 3, fuel: "CNG", features: ["AC", "Rear AC vents", "Music system", "Phone charger"] },
  { name: "Toyota Innova Crysta", category: "premium-suv", reg: "MH 17 XX 0006", seats: 7, luggage: 4, fuel: "Diesel", features: ["AC", "Captain seats", "Rear AC vents", "Phone charger", "Carrier"] },
  { name: "Toyota Innova Crysta", category: "premium-suv", reg: "MH 17 XX 0007", seats: 7, luggage: 4, fuel: "Diesel", features: ["AC", "Captain seats", "Rear AC vents", "Phone charger", "Carrier"] },
  { name: "Toyota Fortuner", category: "luxury", reg: "MH 17 XX 0008", seats: 6, luggage: 4, fuel: "Diesel", features: ["AC", "Leather seats", "Rear AC vents", "Phone charger", "Bottled water"] },
  { name: "Force Traveller 17-seater", category: "tempo-traveller", reg: "MH 17 XX 0009", seats: 17, luggage: 12, fuel: "Diesel", features: ["AC", "Push-back seats", "Music system", "Luggage racks", "Mic"] },
  { name: "Force Traveller 13-seater", category: "tempo-traveller", reg: "MH 17 XX 0010", seats: 13, luggage: 10, fuel: "Diesel", features: ["AC", "Push-back seats", "Music system", "Luggage racks"] },
];

const drivers = [
  { name: "Sample Driver One", phone: "+919000000101", licence: "MH17 0000 0000101", vehicleReg: "MH 17 XX 0002" },
  { name: "Sample Driver Two", phone: "+919000000102", licence: "MH17 0000 0000102", vehicleReg: "MH 17 XX 0004" },
  { name: "Sample Driver Three", phone: "+919000000103", licence: "MH17 0000 0000103", vehicleReg: "MH 17 XX 0006" },
  { name: "Sample Driver Four", phone: "+919000000104", licence: "MH17 0000 0000104", vehicleReg: "MH 17 XX 0009" },
  { name: "Sample Driver Five", phone: "+919000000105", licence: "MH17 0000 0000105", vehicleReg: null },
];

// Prices are listed in CAT_ORDER: economy, sedan, suv, premium-suv, luxury, tempo-traveller
const rentalPlans = [
  { slug: "2-hours-20-km", name: "2 hours / 20 km", kind: "HOURLY" as const, hours: 2, includedKm: 20, description: "A quick darshan run or a ride across town.", prices: [600, 700, 900, 1100, 2500, 1800] },
  { slug: "4-hours-40-km", name: "Half day · 4 hours / 40 km", kind: "HALF_DAY" as const, hours: 4, includedKm: 40, description: "Shirdi local darshan and shopping with the car waiting for you.", prices: [1100, 1300, 1700, 2000, 4500, 3200] },
  { slug: "8-hours-80-km", name: "Full day · 8 hours / 80 km", kind: "FULL_DAY" as const, hours: 8, includedKm: 80, description: "A car and driver at your disposal for the day. Book several days in a row for multi-day use.", prices: [1900, 2200, 2800, 3400, 8000, 5500] },
  { slug: "12-hours-120-km", name: "Extended day · 12 hours / 120 km", kind: "FULL_DAY" as const, hours: 12, includedKm: 120, description: "For long days with early aarti and late returns.", prices: [2700, 3000, 3900, 4700, 11000, 7500] },
  { slug: "outstation", name: "Outstation · per km", kind: "OUTSTATION" as const, hours: 0, includedKm: 300, description: "Plan your own route across Maharashtra. Billed per kilometre with a daily minimum, plus driver allowance.", prices: [] as number[] },
];

type RouteSeed = {
  from: string;
  to: string;
  kind: RouteKind;
  km: number;
  mins: number;
  toll: number;
  parking?: number;
  popular?: boolean;
  both?: boolean;
  description?: string;
  fixed?: number[]; // one-way fare per category, in CAT_ORDER
};

const routes: RouteSeed[] = [
  { from: "shirdi", to: "pune", kind: "INTERCITY", km: 187, mins: 270, toll: 260, popular: true, both: true, description: "Via Ahilyanagar on NH-60 and the Pune–Ahilyanagar highway. A comfortable half-day drive with a tea stop at Supa or Shirur." },
  { from: "shirdi", to: "mumbai", kind: "INTERCITY", km: 245, mins: 330, toll: 720, popular: true, both: true, description: "Via the Samruddhi Mahamarg and Nashik–Mumbai highway (NH-160) through Igatpuri and the Kasara Ghat." },
  { from: "shirdi", to: "nashik", kind: "INTERCITY", km: 90, mins: 125, toll: 150, popular: true, both: true, description: "Via Sinnar on the Shirdi–Nashik highway (NH-160). Around two hours door to door." },
  { from: "shirdi", to: "chhatrapati-sambhajinagar", kind: "INTERCITY", km: 125, mins: 165, toll: 200, popular: true, both: true, description: "Via Vaijapur and the Samruddhi Mahamarg. The usual base for Ajanta and Ellora." },
  { from: "shirdi", to: "trimbakeshwar", kind: "INTERCITY", km: 118, mins: 170, toll: 150, popular: true, description: "Via Sinnar and Nashik, then the Trimbak road to the temple town." },
  { from: "shirdi", to: "shani-shingnapur", kind: "INTERCITY", km: 72, mins: 95, toll: 80, description: "Via Rahuri on the Ahilyanagar road. Most devotees return the same day." },
  { from: "shirdi", to: "mumbai-airport", kind: "AIRPORT", km: 240, mins: 320, toll: 720, parking: 150, popular: true, both: true, description: "Direct drop to Terminal 2 departures, or pickup from arrivals with flight tracking." },
  { from: "shirdi", to: "nashik-airport", kind: "AIRPORT", km: 85, mins: 120, toll: 150, parking: 80, popular: true, both: true, description: "Ozar airport lies on the Nashik side; allow two hours from Shirdi." },
  { from: "shirdi", to: "shirdi-airport", kind: "AIRPORT", km: 15, mins: 25, toll: 0, parking: 60, popular: true, both: true, description: "Shirdi's own airport at Kakadi, twenty-five minutes from the temple.", fixed: [700, 800, 1100, 1400, 3000, 2500] },
  { from: "shirdi", to: "pune-airport", kind: "AIRPORT", km: 185, mins: 260, toll: 260, parking: 120, both: true, description: "Via Ahilyanagar to Lohegaon airport, skirting Pune city traffic." },
  { from: "shirdi", to: "sambhajinagar-airport", kind: "AIRPORT", km: 130, mins: 170, toll: 200, parking: 80, both: true, description: "Chikalthana airport on the east side of Chhatrapati Sambhajinagar." },
  { from: "shirdi", to: "sainagar-shirdi-station", kind: "RAILWAY", km: 3, mins: 10, toll: 0, parking: 30, popular: true, both: true, description: "Sainagar Shirdi terminus, ten minutes from the temple.", fixed: [300, 350, 500, 600, 1500, 1200] },
  { from: "shirdi", to: "kopargaon-station", kind: "RAILWAY", km: 16, mins: 25, toll: 0, parking: 30, popular: true, both: true, description: "Kopargaon is on the Daund–Manmad line and served by many long-distance trains.", fixed: [700, 800, 1100, 1400, 3000, 2500] },
  { from: "shirdi", to: "manmad-junction", kind: "RAILWAY", km: 60, mins: 80, toll: 60, parking: 30, both: true, description: "Manmad is the main junction for trains from Delhi, Kolkata and the north.", fixed: [1500, 1700, 2200, 2700, 5500, 4500] },
];

type PkgSeed = {
  slug: string;
  title: string;
  type: PackageType;
  summary: string;
  description: string;
  hours: number;
  days: number;
  km: number;
  driveMins: number;
  motif: string;
  palette: string;
  featured?: boolean;
  availableDays?: number[];
  earliest?: string;
  latest?: string;
  minAdvance?: number;
  inclusions: string[];
  exclusions: string[];
  stops: { dest: string; day?: number; stay: number; note: string; optional?: boolean; extra?: number }[];
  prices: number[];
  season?: { label: string; from: string; to: string; percent: number };
};

const STD_INCLUSIONS = ["Private AC vehicle with driver", "Fuel for the planned route", "Driver allowance", "Pickup and drop at your Shirdi hotel"];
const STD_EXCLUSIONS = ["Toll, parking and entry tickets", "Darshan passes and pooja charges", "Meals and personal expenses", "Anything not listed under inclusions"];

const packages: PkgSeed[] = [
  {
    slug: "shirdi-shani-shingnapur-darshan",
    title: "Shirdi – Shani Shingnapur Darshan",
    type: "PILGRIMAGE",
    summary: "The classic half-day trip every Shirdi visitor makes — darshan at the open-air shrine of Lord Shani and back.",
    description:
      "Leave Shirdi after breakfast or straight after the morning aarti. The road runs south through Rahuri's sugarcane country to Shani Shingnapur, where the swayambhu stone of Lord Shani stands under the open sky. Your driver waits while you take darshan and offer oil; you are back in Shirdi in time for the next aarti.",
    hours: 5,
    days: 1,
    km: 146,
    driveMins: 190,
    motif: "shrine",
    palette: "dusk",
    featured: true,
    latest: "16:00",
    inclusions: STD_INCLUSIONS,
    exclusions: STD_EXCLUSIONS,
    stops: [{ dest: "shani-shingnapur", stay: 60, note: "Darshan of Lord Shani. Oil and offerings are sold at stalls near the entrance." }],
    prices: [2200, 2500, 3200, 3800, 8000, 6000],
    season: { label: "Year-end season", from: "2026-12-20", to: "2027-01-05", percent: 10 },
  },
  {
    slug: "shirdi-trimbakeshwar-nashik",
    title: "Shirdi – Trimbakeshwar – Nashik",
    type: "PILGRIMAGE",
    summary: "Jyotirlinga darshan at Trimbakeshwar, then the Ramayana sites of Panchavati on the Godavari.",
    description:
      "A full day that covers the two great pilgrim centres west of Shirdi. Start early to reach Trimbakeshwar before the queues build, take darshan of the three-faced linga, then drive back through Nashik for Ramkund, Kalaram Temple and Sita Gufa in Panchavati. Return to Shirdi by evening.",
    hours: 12,
    days: 1,
    km: 262,
    driveMins: 380,
    motif: "shikhara",
    palette: "forest",
    featured: true,
    latest: "08:00",
    minAdvance: 12,
    inclusions: STD_INCLUSIONS,
    exclusions: STD_EXCLUSIONS,
    stops: [
      { dest: "trimbakeshwar", stay: 120, note: "Jyotirlinga darshan. Paid quick-darshan passes are sold at the temple counter." },
      { dest: "panchavati", stay: 120, note: "Ramkund, Kalaram Temple and Sita Gufa — all within a short walk." },
    ],
    prices: [3900, 4300, 5300, 6300, 12500, 9500],
    season: { label: "Year-end season", from: "2026-12-20", to: "2027-01-05", percent: 10 },
  },
  {
    slug: "shirdi-grishneshwar-ellora",
    title: "Shirdi – Grishneshwar – Ellora",
    type: "PILGRIMAGE",
    summary: "Darshan at the twelfth Jyotirlinga followed by the Kailasa Temple at Ellora, a kilometre away.",
    description:
      "Grishneshwar and Ellora sit side by side, which makes this the easiest Jyotirlinga day trip from Shirdi. Take darshan first, then spend the afternoon among the caves — the monolithic Kailasa Temple alone deserves an hour. Ellora is closed on Tuesdays, so this package does not run that day.",
    hours: 9,
    days: 1,
    km: 210,
    driveMins: 300,
    motif: "caves",
    palette: "sandstone",
    featured: true,
    availableDays: [0, 1, 3, 4, 5, 6],
    latest: "10:00",
    inclusions: STD_INCLUSIONS,
    exclusions: STD_EXCLUSIONS,
    stops: [
      { dest: "grishneshwar", stay: 60, note: "Jyotirlinga darshan. Men enter the sanctum bare-chested." },
      { dest: "ellora-caves", stay: 180, note: "Start with Cave 16 (Kailasa), then the Buddhist caves 10 and 12." },
      { dest: "daulatabad-fort", stay: 90, note: "Optional climb of the hill fort on the way back.", optional: true, extra: 400 },
    ],
    prices: [3200, 3600, 4500, 5300, 10500, 8000],
  },
  {
    slug: "saptashrungi-devi-darshan",
    title: "Saptashrungi Devi Darshan",
    type: "PILGRIMAGE",
    summary: "A day in the hills to the Shakti Peetha at Vani, with the option to stop at Panchavati on the way back.",
    description:
      "The road climbs from the Nashik plains into the seven peaks that give Saptashrungi its name. Take the funicular trolley or the 500 steps to the rock-cut shrine of the eighteen-armed goddess. The return can include an evening halt at Ramkund in Nashik.",
    hours: 11,
    days: 1,
    km: 280,
    driveMins: 400,
    motif: "hilltemple",
    palette: "dusk",
    latest: "08:00",
    minAdvance: 12,
    inclusions: STD_INCLUSIONS,
    exclusions: [...STD_EXCLUSIONS, "Funicular trolley tickets"],
    stops: [
      { dest: "saptashrungi-gad", stay: 150, note: "Darshan by trolley or steps. Carry a light jacket in winter." },
      { dest: "panchavati", stay: 90, note: "Evening at Ramkund and Kalaram Temple.", optional: true, extra: 600 },
    ],
    prices: [4200, 4600, 5700, 6800, 13500, 10000],
  },
  {
    slug: "three-jyotirlinga-yatra",
    title: "Three Jyotirlinga Yatra",
    type: "PILGRIMAGE",
    summary: "Grishneshwar, Trimbakeshwar and Bhimashankar — three of Maharashtra's Jyotirlingas in three days from Shirdi.",
    description:
      "A complete Jyotirlinga circuit with Shirdi as your base. Day one heads east to Grishneshwar and Ellora. Day two goes west to Trimbakeshwar and Nashik, with the night in Nashik. Day three crosses the Sahyadris to Bhimashankar before returning to Shirdi. Hotels are not included, so you can stay to your own budget — we are happy to suggest places.",
    hours: 12,
    days: 3,
    km: 980,
    driveMins: 1380,
    motif: "shikhara",
    palette: "saffron",
    featured: true,
    latest: "08:00",
    minAdvance: 24,
    availableDays: [0, 1, 3, 4, 5, 6],
    inclusions: [...STD_INCLUSIONS, "Driver's night halt charges"],
    exclusions: [...STD_EXCLUSIONS, "Hotel stays"],
    stops: [
      { dest: "grishneshwar", day: 1, stay: 60, note: "Day 1 — Jyotirlinga darshan." },
      { dest: "ellora-caves", day: 1, stay: 150, note: "Day 1 — Kailasa Temple and the main caves. Return to Shirdi for the night." },
      { dest: "trimbakeshwar", day: 2, stay: 120, note: "Day 2 — Jyotirlinga darshan at the source of the Godavari." },
      { dest: "panchavati", day: 2, stay: 90, note: "Day 2 — Ramkund and Kalaram Temple. Night halt in Nashik." },
      { dest: "bhimashankar", day: 3, stay: 120, note: "Day 3 — Jyotirlinga darshan in the forest, then the drive back to Shirdi." },
    ],
    prices: [12500, 13800, 17000, 20500, 38000, 31000],
  },
  {
    slug: "maharashtra-pilgrimage-circuit",
    title: "Maharashtra Pilgrimage Circuit",
    type: "PILGRIMAGE",
    summary: "Four days, six shrines: Shani Shingnapur, Grishneshwar, Saptashrungi, Trimbakeshwar, Panchavati and Shirdi.",
    description:
      "Our longest yatra links the major shrines of north Maharashtra in one loop. It suits families and groups who want to complete their darshan without rushing: no day has more than six hours of driving. Night halts are at Chhatrapati Sambhajinagar, Vani and Nashik.",
    hours: 12,
    days: 4,
    km: 820,
    driveMins: 1200,
    motif: "hilltemple",
    palette: "saffron",
    latest: "09:00",
    minAdvance: 48,
    availableDays: [0, 1, 3, 4, 5, 6],
    inclusions: [...STD_INCLUSIONS, "Driver's night halt charges"],
    exclusions: [...STD_EXCLUSIONS, "Hotel stays"],
    stops: [
      { dest: "shani-shingnapur", day: 1, stay: 60, note: "Day 1 — Shani darshan." },
      { dest: "grishneshwar", day: 1, stay: 60, note: "Day 1 — evening darshan. Night halt at Chhatrapati Sambhajinagar." },
      { dest: "ellora-caves", day: 2, stay: 150, note: "Day 2 — morning at the caves." },
      { dest: "saptashrungi-gad", day: 3, stay: 150, note: "Day 3 — Devi darshan after a night at Vani." },
      { dest: "trimbakeshwar", day: 3, stay: 120, note: "Day 3 — Jyotirlinga darshan. Night halt in Nashik." },
      { dest: "panchavati", day: 4, stay: 120, note: "Day 4 — Ramkund at sunrise, then back to Shirdi." },
    ],
    prices: [15500, 17000, 21000, 25000, 46000, 38000],
  },
  {
    slug: "shirdi-local-darshan",
    title: "Shirdi Local Darshan",
    type: "SIGHTSEEING",
    summary: "The places in Shirdi where Sai Baba lived, cooked, rested and taught — in one relaxed half day.",
    description:
      "Beyond the Samadhi Mandir, Shirdi keeps the whole story of Sai Baba within a few streets. Your driver takes you from Khandoba Mandir, where he was first called Sai, to Dwarkamai, Chavadi, Gurusthan and Lendi Baug, waiting at each stop. Ideal for elders and first-time visitors.",
    hours: 4,
    days: 1,
    km: 12,
    driveMins: 40,
    motif: "samadhi",
    palette: "saffron",
    featured: true,
    earliest: "05:00",
    latest: "18:00",
    minAdvance: 3,
    inclusions: ["Private AC vehicle with driver", "Fuel", "Waiting at every stop", "Pickup and drop at your Shirdi hotel"],
    exclusions: ["Darshan passes", "Parking", "Meals and personal expenses"],
    stops: [
      { dest: "khandoba-mandir", stay: 20, note: "Where Mhalsapati greeted Baba with “Aao Sai”." },
      { dest: "dwarkamai-chavadi", stay: 45, note: "The dhuni, the grinding stone and Baba's seat." },
      { dest: "lendi-baug-gurusthan", stay: 30, note: "The neem tree and the Nanda Deep lamp." },
    ],
    prices: [900, 1000, 1400, 1700, 3800, 2800],
  },
  {
    slug: "ellora-daulatabad-heritage-trail",
    title: "Ellora & Daulatabad Heritage Trail",
    type: "SIGHTSEEING",
    summary: "A UNESCO World Heritage Site, a medieval hill fortress and the Taj of the Deccan in one day.",
    description:
      "The best of the Deccan's history lies along one road east of Shirdi. Spend the morning at Ellora's rock-cut temples, climb Daulatabad's ingenious defences after lunch, and reach Bibi Ka Maqbara for the soft evening light. Guides can be hired at each monument.",
    hours: 12,
    days: 1,
    km: 262,
    driveMins: 360,
    motif: "fort",
    palette: "sandstone",
    featured: true,
    availableDays: [0, 1, 3, 4, 5, 6],
    latest: "08:30",
    minAdvance: 12,
    inclusions: STD_INCLUSIONS,
    exclusions: [...STD_EXCLUSIONS, "Monument guides"],
    stops: [
      { dest: "ellora-caves", stay: 180, note: "Kailasa Temple first, then the Buddhist and Jain groups." },
      { dest: "daulatabad-fort", stay: 120, note: "The full climb takes about an hour each way." },
      { dest: "bibi-ka-maqbara", stay: 60, note: "Best in the late afternoon." },
      { dest: "grishneshwar", stay: 45, note: "Add darshan at the Jyotirlinga beside Ellora.", optional: true, extra: 0 },
    ],
    prices: [3900, 4300, 5300, 6300, 12500, 9500],
  },
  {
    slug: "bhandardara-lakes-and-falls",
    title: "Bhandardara Lakes & Falls",
    type: "SIGHTSEEING",
    summary: "Swap the temple crowds for Arthur Lake, Wilson Dam and the waterfalls of the Sahyadris.",
    description:
      "A day in the hills. The drive runs through Sangamner and Akole into the Sahyadri ranges. At Bhandardara you circle Arthur Lake, walk on Wilson Dam and visit Randha Falls and the Umbrella Falls (in flow from July to October). Carry a change of clothes in the monsoon.",
    hours: 12,
    days: 1,
    km: 230,
    driveMins: 350,
    motif: "lake",
    palette: "lagoon",
    featured: true,
    latest: "08:00",
    minAdvance: 12,
    inclusions: STD_INCLUSIONS,
    exclusions: STD_EXCLUSIONS,
    stops: [{ dest: "bhandardara", stay: 300, note: "Arthur Lake circuit, Wilson Dam, Randha Falls and viewpoint stops." }],
    prices: [3600, 4000, 4900, 5800, 11500, 8800],
  },
  {
    slug: "nashik-city-and-panchavati",
    title: "Nashik City & Panchavati",
    type: "SIGHTSEEING",
    summary: "Ghats, old-city temples and an unhurried afternoon in Nashik, with Trimbakeshwar as an add-on.",
    description:
      "Nashik rewards a slower visit than most pilgrims give it. Walk the Godavari ghats at Ramkund, see Kalaram Temple and Sita Gufa, then explore the city's markets and viewpoints. If you have the energy, add the 30-kilometre run out to Trimbakeshwar.",
    hours: 10,
    days: 1,
    km: 190,
    driveMins: 270,
    motif: "ghat",
    palette: "dawn",
    latest: "09:00",
    inclusions: STD_INCLUSIONS,
    exclusions: STD_EXCLUSIONS,
    stops: [
      { dest: "panchavati", stay: 150, note: "Ramkund, Kalaram Temple, Sita Gufa." },
      { dest: "nashik", stay: 120, note: "Lunch and free time in the city." },
      { dest: "trimbakeshwar", stay: 120, note: "Jyotirlinga darshan, 30 km beyond Nashik.", optional: true, extra: 900 },
    ],
    prices: [3000, 3300, 4100, 4900, 9800, 7500],
  },
  {
    slug: "ajanta-ellora-two-days",
    title: "Ajanta & Ellora in Two Days",
    type: "SIGHTSEEING",
    summary: "Both World Heritage cave complexes without the rush, with a night in Chhatrapati Sambhajinagar.",
    description:
      "Ajanta and Ellora are 100 kilometres apart and each needs most of a day. Day one covers Ellora, Grishneshwar and Daulatabad before a night in the city. Day two leaves early for the murals of Ajanta, returning to Shirdi by late evening. Departures are planned around the weekly closures — Ellora on Tuesdays, Ajanta on Mondays.",
    hours: 12,
    days: 2,
    km: 560,
    driveMins: 780,
    motif: "caves",
    palette: "forest",
    latest: "08:00",
    minAdvance: 24,
    availableDays: [1, 3, 4, 5, 6],
    inclusions: [...STD_INCLUSIONS, "Driver's night halt charges"],
    exclusions: [...STD_EXCLUSIONS, "Hotel stay", "Ajanta shuttle bus and monument guides"],
    stops: [
      { dest: "ellora-caves", day: 1, stay: 180, note: "Day 1 — the Kailasa Temple and main caves." },
      { dest: "daulatabad-fort", day: 1, stay: 90, note: "Day 1 — hill fort on the way into the city." },
      { dest: "bibi-ka-maqbara", day: 1, stay: 60, note: "Day 1 — evening visit. Night halt in Chhatrapati Sambhajinagar." },
      { dest: "ajanta-caves", day: 2, stay: 240, note: "Day 2 — caves 1, 2, 16, 17 and 26 are the highlights." },
    ],
    prices: [8200, 9000, 11200, 13500, 25000, 20500],
  },
];

/**
 * `--deploy` is how the hosted build runs this file on every deployment:
 * the catalogue is only loaded into an empty database, so what the team
 * changes in the admin is never put back to the sample data, and the first
 * administrator is created as soon as ADMIN_PASSWORD has been set.
 */
const DEPLOY = process.argv.includes("--deploy");

async function main() {
  // ── Settings (created once; never overwritten so admin edits survive re-seeding)
  const { DEFAULT_SETTINGS, SETTING_KEYS } = await import("../src/lib/settings");
  for (const [k, key] of Object.entries(SETTING_KEYS)) {
    await db.siteSetting.upsert({
      where: { key },
      update: {},
      create: { key, value: DEFAULT_SETTINGS[k as keyof typeof DEFAULT_SETTINGS] },
    });
  }

  // ── First administrator
  const adminEmail = (process.env.ADMIN_EMAIL || "owner@example.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!(await db.adminUser.findUnique({ where: { email: adminEmail } }))) {
    if (adminPassword) {
      await db.adminUser.create({
        data: { email: adminEmail, name: "Owner", role: "OWNER", passwordHash: await bcrypt.hash(adminPassword, 12) },
      });
      console.log(`Created admin user ${adminEmail}`);
    } else if (DEPLOY) {
      console.log("ADMIN_PASSWORD is not set, so no administrator was created. Set ADMIN_EMAIL and ADMIN_PASSWORD and deploy again.");
    } else {
      throw new Error("ADMIN_PASSWORD is not set — run `npm run setup` first.");
    }
  }

  if (DEPLOY && (await db.destination.count()) > 0) {
    console.log("Catalogue already present — left as it is.");
    return;
  }

  // ── Destinations
  const destId = new Map<string, string>();
  for (const [i, d] of destinations.entries()) {
    const data = {
      name: d.name,
      category: d.category,
      tagline: d.tagline,
      description: d.description,
      address: d.address ?? "",
      latitude: d.lat,
      longitude: d.lng,
      distanceFromShirdiKm: d.km,
      travelTimeMinutes: d.mins,
      visitDurationMinutes: d.visit,
      bestTime: d.bestTime ?? "",
      artMotif: d.motif,
      artPalette: d.palette,
      isAttraction: d.attraction ?? true,
      isFeatured: d.featured ?? false,
      sortOrder: i,
    };
    const row = await db.destination.upsert({ where: { slug: d.slug }, update: data, create: { slug: d.slug, ...data } });
    destId.set(d.slug, row.id);
  }

  // ── Photos: only for places that have none yet, so admin uploads are never replaced.
  for (const [slug, photos] of Object.entries(DESTINATION_PHOTOS)) {
    const destinationId = destId.get(slug);
    if (!destinationId) continue;
    if (await db.destinationImage.count({ where: { destinationId } })) continue;
    await db.destinationImage.createMany({ data: photos.map((p, order) => ({ destinationId, ...p, sortOrder: order + 1 })) });
  }

  // ── Vehicle categories, vehicles, drivers
  const catId = new Map<string, string>();
  for (const [i, c] of categories.entries()) {
    const data = { ...c, extraKmRate: c.perKmRate, sortOrder: i };
    const row = await db.vehicleCategory.upsert({ where: { slug: c.slug }, update: data, create: data });
    catId.set(c.slug, row.id);
  }
  const vehicleId = new Map<string, string>();
  for (const v of vehicles) {
    const data = {
      name: v.name,
      categoryId: catId.get(v.category)!,
      seats: v.seats,
      luggage: v.luggage,
      fuelType: v.fuel,
      features: v.features,
    };
    const row = await db.vehicle.upsert({
      where: { registrationNumber: v.reg },
      update: data,
      create: { registrationNumber: v.reg, ...data },
    });
    vehicleId.set(v.reg, row.id);
  }
  for (const d of drivers) {
    const data = {
      name: d.name,
      licenceNumber: d.licence,
      licenceExpiry: new Date("2030-12-31"),
      assignedVehicleId: d.vehicleReg ? vehicleId.get(d.vehicleReg)! : null,
    };
    await db.driver.upsert({ where: { phone: d.phone }, update: {}, create: { phone: d.phone, ...data } });
  }

  // ── Rental plans
  for (const [i, p] of rentalPlans.entries()) {
    const data = { name: p.name, kind: p.kind, hours: p.hours, includedKm: p.includedKm, description: p.description, sortOrder: i };
    const plan = await db.rentalPlan.upsert({ where: { slug: p.slug }, update: data, create: { slug: p.slug, ...data } });
    for (const [j, price] of p.prices.entries()) {
      const vehicleCategoryId = catId.get(CAT_ORDER[j])!;
      await db.rentalPlanPrice.upsert({
        where: { rentalPlanId_vehicleCategoryId: { rentalPlanId: plan.id, vehicleCategoryId } },
        update: { price },
        create: { rentalPlanId: plan.id, vehicleCategoryId, price },
      });
    }
  }

  // ── Routes (optionally in both directions)
  let routeOrder = 0;
  const shortName = (slug: string) =>
    ({ "chhatrapati-sambhajinagar": "chhatrapati-sambhajinagar" })[slug] ?? slug;
  for (const r of routes) {
    const pairs = r.both ? [[r.from, r.to], [r.to, r.from]] : [[r.from, r.to]];
    for (const [from, to] of pairs) {
      const slug = `${shortName(from)}-to-${shortName(to)}`;
      const data = {
        kind: r.kind,
        originId: destId.get(from)!,
        destinationId: destId.get(to)!,
        distanceKm: r.km,
        durationMinutes: r.mins,
        tollEstimate: r.toll,
        parkingEstimate: r.parking ?? 0,
        description: r.description ?? "",
        isPopular: r.popular ?? false,
        sortOrder: routeOrder++,
      };
      const route = await db.route.upsert({ where: { slug }, update: data, create: { slug, ...data } });
      for (const [j, oneWayFare] of (r.fixed ?? []).entries()) {
        const vehicleCategoryId = catId.get(CAT_ORDER[j])!;
        await db.routeFare.upsert({
          where: { routeId_vehicleCategoryId: { routeId: route.id, vehicleCategoryId } },
          update: { oneWayFare },
          create: { routeId: route.id, vehicleCategoryId, oneWayFare },
        });
      }
    }
  }

  // ── Packages with ordered stops and per-category pricing
  for (const [i, p] of packages.entries()) {
    const data = {
      title: p.title,
      type: p.type,
      summary: p.summary,
      description: p.description,
      durationHours: p.hours,
      durationDays: p.days,
      startLocationId: destId.get("shirdi")!,
      totalDistanceKm: p.km,
      driveMinutes: p.driveMins,
      inclusions: p.inclusions,
      exclusions: p.exclusions,
      artMotif: p.motif,
      artPalette: p.palette,
      isFeatured: p.featured ?? false,
      availableDays: p.availableDays ?? [0, 1, 2, 3, 4, 5, 6],
      earliestStart: p.earliest ?? "05:00",
      latestStart: p.latest ?? "14:00",
      minAdvanceHours: p.minAdvance ?? 6,
      sortOrder: i,
    };
    const existing = await db.package.findUnique({ where: { slug: p.slug } });
    if (existing) {
      // Catalogue already seeded: leave stops and prices alone so admin edits survive.
      continue;
    }
    const pkg = await db.package.create({ data: { slug: p.slug, ...data } });
    await db.packageStop.createMany({
      data: p.stops.map((s, order) => ({
        packageId: pkg.id,
        destinationId: destId.get(s.dest)!,
        sortOrder: order + 1,
        dayNumber: s.day ?? 1,
        stayMinutes: s.stay,
        note: s.note,
        isOptional: s.optional ?? false,
        extraCharge: s.extra ?? 0,
      })),
    });
    await db.packagePricing.createMany({
      data: p.prices.map((price, j) => ({ packageId: pkg.id, vehicleCategoryId: catId.get(CAT_ORDER[j])!, price })),
    });
    if (p.season) {
      await db.packagePricing.createMany({
        data: p.prices.map((price, j) => ({
          packageId: pkg.id,
          vehicleCategoryId: catId.get(CAT_ORDER[j])!,
          price: Math.round((price * (100 + p.season!.percent)) / 1000) * 10,
          seasonLabel: p.season!.label,
          validFrom: new Date(p.season!.from),
          validTo: new Date(p.season!.to),
        })),
      });
    }
  }

  // ── One example pricing rule, switched off
  if ((await db.pricingRule.count()) === 0) {
    await db.pricingRule.create({
      data: {
        name: "Festival rush surcharge",
        description: "Example rule. Set the dates and switch it on for Ram Navami, Guru Purnima or Dussehra.",
        serviceTypes: ["INTERCITY", "TRANSFER", "RENTAL"],
        adjustment: "PERCENT",
        value: 10,
        isActive: false,
      },
    });
  }

  // ── Package cover photos: borrowed from a place on the route, where the package has none.
  for (const [slug, placeSlug] of Object.entries(PACKAGE_COVERS)) {
    const cover = DESTINATION_PHOTOS[placeSlug]?.[0];
    if (!cover) continue;
    await db.package.updateMany({
      where: { slug, imageUrl: null },
      data: { imageUrl: cover.url, imageCredit: cover.credit, imageLicense: cover.license, imageSourceUrl: cover.sourceUrl },
    });
  }

  // ── Road geometry worked out during development, so a new database does not
  //    have to ask the routing service for every route on its first build.
  const geometryFile = path.join(__dirname, "route-geometries.json");
  if (existsSync(geometryFile) && (await db.routeGeometry.count()) === 0) {
    const rows = JSON.parse(readFileSync(geometryFile, "utf8"));
    await db.routeGeometry.createMany({ data: rows, skipDuplicates: true });
  }

  const counts = await Promise.all([
    db.destination.count(),
    db.package.count(),
    db.route.count(),
    db.vehicleCategory.count(),
    db.vehicle.count(),
  ]);
  console.log(`Seeded: ${counts[0]} places, ${counts[1]} packages, ${counts[2]} routes, ${counts[3]} vehicle categories, ${counts[4]} vehicles.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
