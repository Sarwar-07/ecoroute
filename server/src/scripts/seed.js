import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes, scrypt } from "node:crypto";
import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import WasteCategory from "../modules/categories/category.model.js";
import ServiceArea from "../modules/areas/area.model.js";
import RecyclingCenter from "../modules/recyclingCenters/recyclingCenter.model.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.resolve(__dirname, "../../.env"),
});

// Matches @better-auth/utils/password (scrypt N=16384, r=16, p=1, dkLen=64)
// so seeded credentials authenticate seamlessly through Better Auth sign-in.
const SCRYPT_CONFIG = {
  N: 16384,
  r: 16,
  p: 1,
  dkLen: 64,
};

export const hashBetterAuthPassword = (password) => {
  const salt = randomBytes(16).toString("hex");
  return new Promise((resolve, reject) => {
    scrypt(
      password.normalize("NFKC"),
      salt,
      SCRYPT_CONFIG.dkLen,
      {
        N: SCRYPT_CONFIG.N,
        r: SCRYPT_CONFIG.r,
        p: SCRYPT_CONFIG.p,
        maxmem: 128 * SCRYPT_CONFIG.N * SCRYPT_CONFIG.r * 2,
      },
      (err, derivedKey) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(`${salt}:${derivedKey.toString("hex")}`);
      }
    );
  });
};

const STARTER_USERS = [
  {
    name: "EcoRoute Admin",
    email: "admin@ecoroute.com",
    password: "Admin@1234",
    role: "admin",
    phone: "+8801700000001",
  },
  {
    name: "EcoRoute Operator",
    email: "operator@ecoroute.com",
    password: "Operator@1234",
    role: "operator",
    phone: "+8801700000002",
  },
  {
    name: "EcoRoute Customer",
    email: "customer@ecoroute.com",
    password: "Customer@1234",
    role: "customer",
    phone: "+8801700000003",
  },
];

const STARTER_CATEGORIES = [
  {
    name: "Plastic",
    slug: "plastic",
    description:
      "Clean recyclable plastics including bottles, containers, and packaging.",
    pricePerKg: 1.5,
    imageUrl:
      "https://res.cloudinary.com/demo/image/upload/v1/ecoroute/plastic-waste.jpg",
    acceptedExamples: ["PET bottles", "HDPE jugs", "Food tubs", "Plastic crates"],
    guidelines: "Rinse containers and flatten bottles before pickup.",
    isActive: true,
  },
  {
    name: "Paper",
    slug: "paper",
    description:
      "Dry paper, office documents, newspapers, and corrugated cardboard.",
    pricePerKg: 1.0,
    imageUrl:
      "https://res.cloudinary.com/demo/image/upload/v1/ecoroute/paper-waste.jpg",
    acceptedExamples: [
      "Cardboard boxes",
      "Newspapers",
      "Office paper",
      "Magazines",
    ],
    guidelines: "Keep dry and flatten cardboard boxes prior to collection.",
    isActive: true,
  },
  {
    name: "E-Waste",
    slug: "e-waste",
    description:
      "Discarded electronics, cables, batteries, and small household appliances.",
    pricePerKg: 4.5,
    imageUrl:
      "https://res.cloudinary.com/demo/image/upload/v1/ecoroute/ewaste.jpg",
    acceptedExamples: [
      "Old laptops",
      "Mobile phones",
      "Power cables",
      "Circuit boards",
    ],
    guidelines: "Wipe personal data and bag loose batteries separately.",
    isActive: true,
  },
  {
    name: "Organic",
    slug: "organic",
    description:
      "Compostable kitchen scraps, garden trimmings, and biodegradable waste.",
    pricePerKg: 0.75,
    imageUrl:
      "https://res.cloudinary.com/demo/image/upload/v1/ecoroute/organic-waste.jpg",
    acceptedExamples: [
      "Fruit peels",
      "Vegetable scraps",
      "Garden leaves",
      "Coffee grounds",
    ],
    guidelines: "Exclude plastic bags, foil, and synthetic packaging.",
    isActive: true,
  },
  {
    name: "Glass",
    slug: "glass",
    description:
      "Clear and colored glass bottles and jars sorted safely for recycling.",
    pricePerKg: 1.25,
    imageUrl:
      "https://res.cloudinary.com/demo/image/upload/v1/ecoroute/glass-waste.jpg",
    acceptedExamples: ["Glass bottles", "Jam jars", "Beverage containers"],
    guidelines: "Rinse jars, remove metal lids, and pack safely to prevent breakage.",
    isActive: true,
  },
  {
    name: "Metal",
    slug: "metal",
    description:
      "Scrap aluminum, tin cans, steel items, and non-hazardous household metals.",
    pricePerKg: 3.0,
    imageUrl:
      "https://res.cloudinary.com/demo/image/upload/v1/ecoroute/metal-waste.jpg",
    acceptedExamples: [
      "Aluminum cans",
      "Tin food cans",
      "Copper wire",
      "Steel scrap",
    ],
    guidelines: "Empty and rinse food tins; bundle sharp pieces safely.",
    isActive: true,
  },
];

const STARTER_AREAS = [
  {
    name: "Dhanmondi",
    city: "Dhaka",
    postalCodes: ["1205", "1209"],
    description: "Residential and commercial pickup zone covering Dhanmondi.",
    isActive: true,
  },
  {
    name: "Gulshan",
    city: "Dhaka",
    postalCodes: ["1212"],
    description: "Gulshan 1 & 2 residential, diplomatic, and office zone.",
    isActive: true,
  },
  {
    name: "Uttara",
    city: "Dhaka",
    postalCodes: ["1230"],
    description: "Northern residential sectors across Uttara.",
    isActive: true,
  },
  {
    name: "Mirpur",
    city: "Dhaka",
    postalCodes: ["1216"],
    description: "Mirpur residential blocks and surrounding neighborhoods.",
    isActive: true,
  },
];

async function seedUsers() {
  const db = mongoose.connection.db;
  const usersCollection = db.collection("user");
  const accountsCollection = db.collection("account");

  for (const starter of STARTER_USERS) {
    const email = starter.email.toLowerCase();
    const existing = await usersCollection.findOne({ email });

    if (existing) {
      console.log(`[Seed] User already exists: ${email} (${existing.role})`);
      continue;
    }

    const now = new Date();
    const userId = new mongoose.Types.ObjectId();
    const hashedPassword = await hashBetterAuthPassword(starter.password);

    await usersCollection.insertOne({
      _id: userId,
      name: starter.name,
      email,
      emailVerified: true,
      image: null,
      phone: starter.phone,
      role: starter.role,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    await accountsCollection.insertOne({
      _id: new mongoose.Types.ObjectId(),
      userId,
      accountId: userId.toString(),
      providerId: "credential",
      password: hashedPassword,
      createdAt: now,
      updatedAt: now,
    });

    console.log(`[Seed] Created ${starter.role} user: ${email}`);
  }
}

async function seedCategories() {
  const seeded = [];

  for (const cat of STARTER_CATEGORIES) {
    let doc = await WasteCategory.findOne({ slug: cat.slug });
    if (doc) {
      console.log(`[Seed] Category already exists: ${cat.name}`);
    } else {
      doc = await WasteCategory.create(cat);
      console.log(`[Seed] Created category: ${cat.name}`);
    }
    seeded.push(doc);
  }

  return seeded;
}

async function seedAreas() {
  const seeded = [];

  for (const area of STARTER_AREAS) {
    let doc = await ServiceArea.findOne({ name: area.name });
    if (doc) {
      console.log(`[Seed] Service area already exists: ${area.name}`);
    } else {
      doc = await ServiceArea.create(area);
      console.log(`[Seed] Created service area: ${area.name}`);
    }
    seeded.push(doc);
  }

  return seeded;
}

async function seedRecyclingCenters(categories, areas) {
  const bySlug = new Map(categories.map((c) => [c.slug, c._id]));
  const byArea = new Map(areas.map((a) => [a.name, a._id]));

  const centers = [
    {
      name: "EcoRoute Central Recovery Hub",
      address: "Plot 14, Satmasjid Road, Dhanmondi, Dhaka",
      areaId: byArea.get("Dhanmondi") || areas[0]?._id || null,
      contactPhone: "+8801711000101",
      acceptedCategories: [
        bySlug.get("plastic"),
        bySlug.get("paper"),
        bySlug.get("glass"),
        bySlug.get("metal"),
      ].filter(Boolean),
      capacityKgPerDay: 5000,
      isActive: true,
    },
    {
      name: "GreenTech E-Waste & Metal Facility",
      address: "Road 45, Gulshan 2, Dhaka",
      areaId: byArea.get("Gulshan") || areas[1]?._id || null,
      contactPhone: "+8801711000102",
      acceptedCategories: [
        bySlug.get("e-waste"),
        bySlug.get("metal"),
        bySlug.get("plastic"),
      ].filter(Boolean),
      capacityKgPerDay: 3200,
      isActive: true,
    },
    {
      name: "Northside Compost & Material Center",
      address: "Sector 7, Sonargaon Janapath, Uttara, Dhaka",
      areaId: byArea.get("Uttara") || areas[2]?._id || null,
      contactPhone: "+8801711000103",
      acceptedCategories: [
        bySlug.get("organic"),
        bySlug.get("paper"),
        bySlug.get("plastic"),
        bySlug.get("glass"),
      ].filter(Boolean),
      capacityKgPerDay: 4000,
      isActive: true,
    },
  ];

  for (const center of centers) {
    const existing = await RecyclingCenter.findOne({ name: center.name });
    if (existing) {
      console.log(`[Seed] Recycling center already exists: ${center.name}`);
      continue;
    }

    await RecyclingCenter.create(center);
    console.log(`[Seed] Created recycling center: ${center.name}`);
  }
}

export async function runSeed() {
  try {
    await connectDB();
    await seedUsers();
    const categories = await seedCategories();
    const areas = await seedAreas();
    await seedRecyclingCenters(categories, areas);
    console.log("[Seed] EcoRoute database seeding completed.");
  } finally {
    await mongoose.disconnect();
  }
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isMainModule) {
  runSeed().catch((error) => {
    console.error("[Seed] Seeding failed:", error);
    process.exit(1);
  });
}
