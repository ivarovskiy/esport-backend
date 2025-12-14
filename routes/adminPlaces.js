// routes/adminPlaces.js
const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const Place = require("../models/Place");

/**
 * Невеликий helper: перетворити Place в DTO
 * (щоб фронту було зручно, і одразу віддати lat/lng + address/adress)
 */
function placeToDto(p) {
  // let lat = p.lat;
  // let lng = p.lng;

  // if (
  //   (lat === undefined || lng === undefined) &&
  //   p.location &&
  //   Array.isArray(p.location.coordinates) &&
  //   p.location.coordinates.length === 2
  // ) {
  //   lng = p.location.coordinates[0];
  //   lat = p.location.coordinates[1];
  // }

  const hasLocation =
    p.location &&
    Array.isArray(p.location.coordinates) &&
    p.location.coordinates.length === 2;

  const lat = hasLocation ? p.location.coordinates[1] : null;
  const lng = hasLocation ? p.location.coordinates[0] : null;

  return {
    id: p._id,
    legacyId: p.legacyId,
    name: p.name,
    description: p.description || "",
    // у деяких місцях у тебе pl.adress, тому підтримуємо обидва
    address: p.address || p.adress || "",
    contacts: p.contacts || "",
    workingHours: p.workingHours || "",
    sportName: p.sportName || "",
    lat: typeof lat === "number" ? lat : null,
    lng: typeof lng === "number" ? lng : null,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

/**
 * GET /api/admin/places
 * Лістинг локацій з простим пошуком
 */
router.get("/", auth, admin, async (req, res) => {
  try {
    const { q } = req.query;

    const filter = {};

    if (q && q.trim()) {
      const regex = new RegExp(q.trim(), "i");
      filter.$or = [
        { name: regex },
        { sportName: regex },
        { address: regex },
        { adress: regex }, // legacy
      ];
    }

    const places = await Place.find(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(500); // на всякий випадок

    res.json(places.map(placeToDto));
  } catch (err) {
    console.error("Error in GET /api/admin/places", err);
    res.status(500).json({ msg: "Server error" });
  }
});

/**
 * GET /api/admin/places/:id
 * Деталі однієї локації
 */
router.get("/:id", auth, admin, async (req, res) => {
  try {
    const place = await Place.findById(req.params.id);
    if (!place) {
      return res.status(404).json({ msg: "Локацію не знайдено" });
    }

    res.json(placeToDto(place));
  } catch (err) {
    console.error("Error in GET /api/admin/places/:id", err);
    res.status(500).json({ msg: "Server error" });
  }
});

/**
 * PUT /api/admin/places/:id
 * Повне редагування локації
 */
router.put("/:id", auth, admin, async (req, res) => {
  try {
    const {
      name,
      description,
      address,
      contacts,
      workingHours,
      sportName,
      lat,
      lng,
    } = req.body;

    const place = await Place.findById(req.params.id);
    if (!place) {
      return res.status(404).json({ msg: "Локацію не знайдено" });
    }

    if (!name || !sportName) {
      return res
        .status(400)
        .json({ msg: "Назва та вид спорту є обов'язковими" });
    }

    place.name = name;
    place.description = description || "";
    // підтримуємо і address, і старе adress
    place.address = address || "";
    place.adress = address || "";
    place.contacts = contacts || "";
    place.workingHours = workingHours || "";
    place.sportName = sportName || "";

    let parsedLat = lat !== "" && lat !== null ? Number(lat) : null;
    let parsedLng = lng !== "" && lng !== null ? Number(lng) : null;

    if (!isNaN(parsedLat) && !isNaN(parsedLng)) {
      place.lat = parsedLat;
      place.lng = parsedLng;
      place.location = {
        type: "Point",
        coordinates: [parsedLng, parsedLat],
      };
    } else {
      // якщо координати очищено
      place.lat = undefined;
      place.lng = undefined;
      place.location = undefined;
    }

    await place.save();
    res.json(placeToDto(place));
  } catch (err) {
    console.error("Error in PUT /api/admin/places/:id", err);
    res.status(500).json({ msg: "Server error" });
  }
});

/**
 * (опціонально)
 * DELETE /api/admin/places/:id
 * Видалити локацію
 */
router.delete("/:id", auth, admin, async (req, res) => {
  try {
    const place = await Place.findById(req.params.id);
    if (!place) {
      return res.status(404).json({ msg: "Локацію не знайдено" });
    }

    await place.deleteOne();
    res.json({ msg: "Локацію видалено" });
  } catch (err) {
    console.error("Error in DELETE /api/admin/places/:id", err);
    res.status(500).json({ msg: "Server error" });
  }
});

module.exports = router;
