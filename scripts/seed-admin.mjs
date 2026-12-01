import { readFileSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { MongoClient } from "mongodb";
import bcrypt from "bcryptjs";

function loadEnvFile(file) {
  if (!existsSync(file)) return;
  const text = readFileSync(file, "utf8");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const index = line.indexOf("=");
    if (index === -1) continue;
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "digitalmart";
const email = (process.env.ADMIN_EMAIL || "admin@digitalmartbd.com").trim().toLowerCase();
const name = (process.env.ADMIN_NAME || "Store Admin").trim();
const providedPassword = process.env.ADMIN_PASSWORD;
const password = providedPassword || randomBytes(9).toString("base64url");

if (!uri) {
  console.error("MONGODB_URI is missing. Add it to .env.local first.");
  process.exit(1);
}

const client = new MongoClient(uri);
await client.connect();
const db = client.db(dbName);

await db.collection("users").createIndex({ email: 1 }, { unique: true, sparse: true });
await db.collection("sessions").createIndex({ tokenHash: 1 }, { unique: true });
await db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
await db.collection("orders").createIndex({ orderNumber: 1 }, { unique: true });
await db.collection("coupons").createIndex({ code: 1 }, { unique: true });

const existing = await db.collection("users").findOne({ email });
const passwordHash = await bcrypt.hash(password, 11);

if (existing) {
  await db.collection("users").updateOne(
    { _id: existing._id },
    { $set: { name, passwordHash, role: "admin", status: "active", updatedAt: new Date() } }
  );
  console.log(`Updated admin account: ${email}`);
} else {
  await db.collection("users").insertOne({
    name,
    email,
    phone: process.env.ADMIN_PHONE || "",
    passwordHash,
    role: "admin",
    status: "active",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  console.log(`Created admin account: ${email}`);
}

if (!providedPassword) {
  console.log(`Generated password: ${password}`);
  console.log("Save it now, then sign in at /admin/login and change it from Account & security.");
} else {
  console.log("Password taken from ADMIN_PASSWORD.");
}

await client.close();
