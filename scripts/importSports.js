// scripts/importSports.js
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Sport = require("../models/Sport");

// ⚠️ Підлаштуй шлях під реально розташування файлу
const sportsPath = path.join(
  __dirname,
  "..",
  "data",
  "sports.data.json"
);

async function importSports() {
  try {
    await connectDB();

    const raw = fs.readFileSync(sportsPath, "utf-8");
    const jsonData = JSON.parse(raw);

    const kinds = jsonData["Kinds of sports"]; // { Індивідуальні: [...], Командні: [...] }

    const docs = [];

    Object.keys(kinds).forEach((category) => {
      kinds[category].forEach((item) => {
        docs.push({
          name: item.Name,
          category,
          subspecies: item.Subspecies || [],
        });
      });
    });

    await Sport.deleteMany({});
    await Sport.insertMany(docs);

    console.log(`Imported ${docs.length} sports`);
    process.exit(0);
  } catch (err) {
    console.error("Import error", err);
    process.exit(1);
  }
}

importSports();
