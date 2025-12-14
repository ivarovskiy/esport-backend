// routes/sports.js
const express = require("express");
const router = express.Router();
const { check, validationResult } = require("express-validator");

const Sport = require("../models/Sport");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

// ==================== ПУБЛІЧНА ЧАСТИНА ====================

// @route   GET api/sports
// @desc    Отримати всі види спорту в структурі, подібній до sports.data.json
// @access  Public
router.get("/", async (req, res) => {
  try {
    const sports = await Sport.find();

    const kinds = {};

    sports.forEach((s) => {
      if (!kinds[s.category]) {
        kinds[s.category] = [];
      }
      kinds[s.category].push({
        Name: s.name,
        Subspecies: s.subspecies || [],
      });
    });

    res.json({
      "Kinds of sports": kinds,
    });
  } catch (err) {
    console.error("Error fetching sports", err);
    res.status(500).send("Server error");
  }
});

// ==================== АДМІНСЬКА ЧАСТИНА ====================

// @route   GET api/sports/list
// @desc    Плоский список видів спорту для адмін-панелі
// @access  Private/Admin
router.get("/list", auth, admin, async (req, res) => {
  try {
    const sports = await Sport.find().sort({ category: 1, name: 1 });
    res.json(sports);
  } catch (err) {
    console.error("Error in GET /api/sports/list", err);
    res.status(500).json({ msg: "Server error" });
  }
});

// @route   POST api/sports
// @desc    Створити новий вид спорту
// @access  Private/Admin
router.post(
  "/",
  [
    auth,
    admin,
    [
      check("name", "Назва виду спорту є обов'язковою").not().isEmpty(),
      check("category", "Категорія є обов'язковою").not().isEmpty(),
    ],
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    let { name, category, subspecies } = req.body;

    // subspecies може прийти як рядок "3х3, 5х5" або як масив
    if (typeof subspecies === "string") {
      subspecies = subspecies
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (!Array.isArray(subspecies)) {
      subspecies = [];
    }

    try {
      const sport = new Sport({
        name,
        category,
        subspecies,
      });

      await sport.save();
      res.status(201).json(sport);
    } catch (err) {
      console.error("Error in POST /api/sports", err);
      res.status(500).json({ msg: "Server error" });
    }
  }
);

// @route   PUT api/sports/:id
// @desc    Оновити існуючий вид спорту
// @access  Private/Admin
router.put(
  "/:id",
  [
    auth,
    admin,
    [
      check("name", "Назва виду спорту є обов'язковою").not().isEmpty(),
      check("category", "Категорія є обов'язковою").not().isEmpty(),
    ],
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    let { name, category, subspecies } = req.body;

    if (typeof subspecies === "string") {
      subspecies = subspecies
        .split(/[,;\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (!Array.isArray(subspecies)) {
      subspecies = [];
    }

    try {
      const sport = await Sport.findById(req.params.id);
      if (!sport) {
        return res.status(404).json({ msg: "Вид спорту не знайдено" });
      }

      sport.name = name;
      sport.category = category;
      sport.subspecies = subspecies;

      await sport.save();
      res.json(sport);
    } catch (err) {
      console.error("Error in PUT /api/sports/:id", err);
      res.status(500).json({ msg: "Server error" });
    }
  }
);

// @route   DELETE api/sports/:id
// @desc    Видалити вид спорту
// @access  Private/Admin
router.delete("/:id", auth, admin, async (req, res) => {
  try {
    const sport = await Sport.findById(req.params.id);
    if (!sport) {
      return res.status(404).json({ msg: "Вид спорту не знайдено" });
    }

    await sport.deleteOne();

    res.json({ msg: "Вид спорту видалено" });
  } catch (err) {
    console.error("Error in DELETE /api/sports/:id", err);
    res.status(500).json({ msg: "Server error" });
  }
});

module.exports = router;
