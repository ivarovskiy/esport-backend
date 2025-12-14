// routes/places.js
const express = require("express");
const router = express.Router();
const Place = require("../models/Place");

// @route   GET api/places
// @desc    Отримати всі місця
// @access  Public
router.get("/", async (req, res) => {
  try {
    const places = await Place.find();

    // Трохи підчищаємо відповідь під фронт:
    const result = places.map((p) => ({
      id: p.legacyId,
      _id: p._id,
      photos: p.photos,
      name: p.name,
      description: p.description,
      adress: p.address,
      contacts: p.contacts,
      workingHours: p.workingHours,
      rating: p.avgRating || 0,         // <- щоб PlaceCard не падала
      ratingsCount: p.ratingsCount || 0,
      lat: p.location.coordinates[1],
      lng: p.location.coordinates[0],
      sportName: p.sportName,
    }));

    res.json(result);
  } catch (err) {
    console.error("Error fetching places", err);
    res.status(500).send("Server error");
  }
});

// @route   GET api/places/:id
// @desc    Отримати одне місце (по legacyId)
// @access  Public
router.get("/:id", async (req, res) => {
  try {
    const legacyId = Number(req.params.id);
    const p = await Place.findOne({ legacyId });

    if (!p) {
      return res.status(404).json({ msg: "Place not found" });
    }

    const place = {
      id: p.legacyId,
      _id: p._id,
      photos: p.photos,
      name: p.name,
      description: p.description,
      adress: p.address,
      contacts: p.contacts,
      workingHours: p.workingHours,
      rating: p.avgRating || 0,         // <- щоб PlaceCard не падала
      ratingsCount: p.ratingsCount || 0,
      lat: p.location.coordinates[1],
      lng: p.location.coordinates[0],
      sportName: p.sportName,
    }

    res.json(place);
  } catch (err) {
    console.error("Error fetching place", err);
    res.status(500).send("Server error");
  }
});

module.exports = router;
