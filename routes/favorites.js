const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const Place = require("../models/Place");
const Favorite = require("../models/Favorite");

// @route   POST api/favorites/:placeId
// @desc    Тогл "додати / прибрати з обраних" для місця (placeId = legacyId)
// @access  Private
router.post("/:placeId", auth, async (req, res) => {
  const legacyId = Number(req.params.placeId);

  try {
    const place = await Place.findOne({ legacyId });
    if (!place) {
      return res.status(404).json({ msg: "Місце не знайдено" });
    }

    let favorite = await Favorite.findOne({
      user: req.user.id,
      place: place._id,
    });

    if (favorite) {
      // вже в обраних — прибираємо
      await favorite.deleteOne();
    } else {
      // додаємо в обрані
      favorite = new Favorite({
        user: req.user.id,
        place: place._id,
        placeLegacyId: legacyId,
      });
      await favorite.save();
    }

    // повернемо оновлений список id обраних для користувача
    const favorites = await Favorite.find({ user: req.user.id }).select(
      "placeLegacyId"
    );
    const ids = favorites.map((f) => f.placeLegacyId);

    res.json({ favorites: ids });
  } catch (err) {
    console.error("Error in POST /api/favorites/:placeId", err);
    res.status(500).send("Server error");
  }
});

// @route   GET api/favorites/my
// @desc    Отримати обрані місця користувача
// @access  Private
router.get("/my", auth, async (req, res) => {
  try {
    const favorites = await Favorite.find({ user: req.user.id }).populate(
      "place",
      "name legacyId sportName"
    );

    const result = favorites.map((f) => ({
      id: f.placeLegacyId,
      placeName: f.place?.name || null,
      sportName: f.place?.sportName || null,
      createdAt: f.createdAt,
    }));

    res.json(result);
  } catch (err) {
    console.error("Error in GET /api/favorites/my", err);
    res.status(500).send("Server error");
  }
});

module.exports = router;
