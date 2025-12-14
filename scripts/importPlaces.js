// scripts/importPlaces.js
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Place = require("../models/Place");

const markersPath = path.join(__dirname, "..", "data", "markers.json");
const placesPath = path.join(__dirname,  "..", "data", "places.json");

async function importPlaces() {
  try {
    await connectDB();

    const markersRaw = fs.readFileSync(markersPath, "utf-8");
    const placesRaw = fs.readFileSync(placesPath, "utf-8");

    const markers = JSON.parse(markersRaw);
    const places = JSON.parse(placesRaw);

    // Карта: placeId -> дані маркера
    const markersByPlaceId = {};
    markers.forEach((m) => {
      markersByPlaceId[m.placeId] = m;
    });

    const docs = [];

    places.forEach((pl) => {
      const marker = markersByPlaceId[pl.id];
      if (!marker) {
        console.warn(`Маркер для place.id=${pl.id} не знайдено, пропускаю`);
        return;
      }

      docs.push({
        legacyId: pl.id,
        name: pl.name,
        description: pl.description,
        address: pl.adress,
        contacts: pl.contacts,
        workingHours: pl.workingHours,
        photos: pl.photos || [],
        location: {
          type: "Point",
          coordinates: [marker.lng, marker.lat], // [lng, lat]
        },
        sportName: marker.sportName || null,
        avgRating: pl.rating || 0,
        ratingsCount: pl.rating ? 1 : 0, // умовно, потім перерахунок
      });
    });

    // Очищаємо колекцію перед імпортом (якщо треба)
    await Place.deleteMany({});
    await Place.insertMany(docs);

    console.log(`Imported ${docs.length} places`);
    process.exit(0);
  } catch (err) {
    console.error("Import error", err);
    process.exit(1);
  }
}

importPlaces();
