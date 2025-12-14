// routes/suggestions.js
const express = require("express");
const router = express.Router();
const { check, validationResult } = require("express-validator");

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const Suggestion = require("../models/Suggestion");
const Place = require("../models/Place");


// Допоміжна функція: наступний legacyId для Place (максимальний + 1)
async function getNextLegacyId() {
  const last = await Place.findOne().sort({ legacyId: -1 }).select("legacyId");
  return last ? last.legacyId + 1 : 1;
}
// ==================== ПУБЛІЧНА ЧАСТИНА (юзери) ====================

// @route   POST api/suggestions
// @desc    Запропонувати нове місце
// @access  Private
router.post(
  "/",
  [
    auth,
    [
      check("name", "Назва місця є обов'язковою").not().isEmpty(),
      check("sportName", "Вид спорту є обов'язковим").not().isEmpty(),
    ],
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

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

    try {
      const suggestion = new Suggestion({
        user: req.user.id,
        name,
        description,
        address,
        contacts,
        workingHours,
        sportName,
      });

      if (lat && lng) {
        suggestion.location = {
          type: "Point",
          coordinates: [Number(lng), Number(lat)],
        };
      }

      await suggestion.save();

      res.status(201).json(suggestion);
    } catch (err) {
      console.error("Error in POST /api/suggestions:", err.message);
      res.status(500).send("Server error");
    }
  }
);

// @route   GET api/suggestions/my
// @desc    Отримати власні пропозиції користувача
// @access  Private
router.get("/my", auth, async (req, res) => {
  try {
    const suggestions = await Suggestion.find({ user: req.user.id }).sort({
      createdAt: -1,
    });
    res.json(suggestions);
  } catch (err) {
    console.error("Error in GET /api/suggestions/my:", err.message);
    res.status(500).send("Server error");
  }
});

// ==================== АДМІНСЬКА ЧАСТИНА ====================

// @route   GET api/suggestions
// @desc    Отримати всі пропозиції (з фільтрами) для адміна
// @access  Private/Admin
router.get("/", auth, admin, async (req, res) => {
  try {
    const { status, q } = req.query;

    const filter = {};
    if (status && ["pending", "approved", "rejected"].includes(status)) {
      filter.status = status;
    }

    if (q && q.trim()) {
      // простий текстовий пошук по назві / виду спорту / адресі
      const regex = new RegExp(q.trim(), "i");
      filter.$or = [
        { name: regex },
        { sportName: regex },
        { address: regex },
      ];
    }

    const suggestions = await Suggestion.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.json(suggestions);
  } catch (err) {
    console.error("Error in GET /api/suggestions (admin):", err.message);
    res.status(500).send("Server error");
  }
});

// @route   GET api/suggestions/:id
// @desc    Отримати одну пропозицію (деталі) для адміна
// @access  Private/Admin
router.get("/:id", auth, admin, async (req, res) => {
  try {
    const suggestion = await Suggestion.findById(req.params.id).populate(
      "user",
      "name email"
    );

    if (!suggestion) {
      return res.status(404).json({ msg: "Пропозицію не знайдено" });
    }

    res.json(suggestion);
  } catch (err) {
    console.error("Error in GET /api/suggestions/:id:", err.message);
    res.status(500).send("Server error");
  }
});

// @route   PATCH api/suggestions/:id
// @desc    Оновити статус / коментар адміністратора
// @access  Private/Admin
router.patch(
  "/:id",
  [
    auth,
    admin,
    [
      check("status")
        .optional()
        .isIn(["pending", "approved", "rejected"])
        .withMessage("Некоректний статус"),
      check("adminComment")
        .optional()
        .isString()
        .withMessage("adminComment має бути рядком"),
    ],
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status, adminComment } = req.body;

    try {
      const suggestion = await Suggestion.findById(req.params.id);
      if (!suggestion) {
        return res.status(404).json({ msg: "Пропозицію не знайдено" });
      }

      if (status) {
        suggestion.status = status;
      }
      if (typeof adminComment === "string") {
        suggestion.adminComment = adminComment;
      }

      await suggestion.save();

      const populated = await suggestion.populate("user", "name email");

      res.json(populated);
    } catch (err) {
      console.error("Error in PATCH /api/suggestions/:id:", err.message);
      res.status(500).send("Server error");
    }
  }
);

/**
 * GET /api/suggestions/admin
 * Список усіх пропозицій для адмінки (з користувачем)
 */
router.get("/admin", auth, admin, async (req, res) => {
  try {
    const suggestions = await Suggestion.find()
      .populate("user", "name email createdAt")
      .sort({ createdAt: -1 });

    res.json(suggestions);
  } catch (err) {
    console.error("Error in GET /api/suggestions/admin", err);
    res.status(500).send("Server error");
  }
});

/**
 * GET /api/suggestions/admin/:id
 * Деталі однієї пропозиції
 */
router.get("/admin/:id", auth, admin, async (req, res) => {
  try {
    const suggestion = await Suggestion.findById(req.params.id)
      .populate("user", "name email createdAt")
      .populate("place", "legacyId name");

    if (!suggestion) {
      return res.status(404).json({ msg: "Пропозицію не знайдено" });
    }

    res.json(suggestion);
  } catch (err) {
    console.error("Error in GET /api/suggestions/admin/:id", err);
    res.status(500).send("Server error");
  }
});

/**
 * PUT /api/suggestions/admin/:id
 * 🔧 Повне редагування пропозиції адміном
 */
router.put(
  "/admin/:id",
  [
    auth,
    admin,
    [
      check("name", "Назва місця є обов'язковою").not().isEmpty(),
      check("sportName", "Вид спорту є обов'язковим").not().isEmpty(),
    ],
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name,
      description,
      address,
      contacts,
      workingHours,
      sportName,
      lat,
      lng,
      status,
      adminComment,
    } = req.body;

    try {
      const suggestion = await Suggestion.findById(req.params.id);
      if (!suggestion) {
        return res.status(404).json({ msg: "Пропозицію не знайдено" });
      }

      suggestion.name = name;
      suggestion.description = description || "";
      suggestion.address = address || "";
      suggestion.contacts = contacts || "";
      suggestion.workingHours = workingHours || "";
      suggestion.sportName = sportName;

      if (lat && lng) {
        suggestion.location = {
          type: "Point",
          coordinates: [Number(lng), Number(lat)],
        };
      } else {
        suggestion.location = undefined;
      }

      if (status && ["pending", "approved", "rejected"].includes(status)) {
        suggestion.status = status;
      }

      if (typeof adminComment === "string") {
        suggestion.adminComment = adminComment;
      }

      await suggestion.save();

      // ⚠️ populate на документі — по черзі або масивом
      await suggestion.populate([
        { path: "user", select: "name email createdAt" },
        { path: "place", select: "legacyId name" },
      ]);

      res.json(suggestion);
    } catch (err) {
      console.error("Error in PUT /api/suggestions/admin/:id", err);
      res.status(500).send("Server error");
    }
  }
);

/**
 * POST /api/suggestions/admin/:id/approve
 * ✅ Схвалити пропозицію і (якщо потрібно) створити Place, який бачать усі.
 */
router.post("/admin/:id/approve", auth, admin, async (req, res) => {
  try {
    const { adminComment } = req.body;

    const suggestion = await Suggestion.findById(req.params.id).populate(
      "place"
    );
    if (!suggestion) {
      return res.status(404).json({ msg: "Пропозицію не знайдено" });
    }

    // якщо вже є place – просто оновлюємо статус пропозиції
    let place = suggestion.place;

    if (!place) {
      // створюємо НОВУ локацію
      const legacyId = await getNextLegacyId();

      const location =
        suggestion.location &&
        Array.isArray(suggestion.location.coordinates) &&
        suggestion.location.coordinates.length === 2
          ? suggestion.location
          : undefined;

      place = new Place({
        legacyId,
        name: suggestion.name,
        description: suggestion.description,
        address: suggestion.address,
        contacts: suggestion.contacts,
        workingHours: suggestion.workingHours,
        photos: [],
        location: location || {
          type: "Point",
          coordinates: [35.033216, 48.467189], // fallback
        },
        sportName: suggestion.sportName,
      });

      await place.save();
      suggestion.place = place._id;
    } else {
      // якщо place вже існує — синхронізуємо
      place.name = suggestion.name;
      place.description = suggestion.description;
      place.address = suggestion.address;
      place.contacts = suggestion.contacts;
      place.workingHours = suggestion.workingHours;
      place.sportName = suggestion.sportName;

      if (
        suggestion.location &&
        Array.isArray(suggestion.location.coordinates) &&
        suggestion.location.coordinates.length === 2
      ) {
        place.location = suggestion.location;
      }

      await place.save();
    }

    suggestion.status = "approved";
    if (typeof adminComment === "string") {
      suggestion.adminComment = adminComment;
    }
    await suggestion.save();

    await suggestion.populate([
      { path: "user", select: "name email createdAt" },
      { path: "place", select: "legacyId name" },
    ]);

    res.json({
      suggestion,
      place,
    });
  } catch (err) {
    console.error("Error in POST /api/suggestions/admin/:id/approve", err);
    res.status(500).send("Server error");
  }
});


module.exports = router;
