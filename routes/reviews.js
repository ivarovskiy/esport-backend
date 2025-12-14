// routes/reviews.js
const express = require("express");
const router = express.Router();
const { check, validationResult } = require("express-validator");

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const Place = require("../models/Place");
const Review = require("../models/Review");

// допоміжна функція перерахунку рейтингу
async function recalcPlaceRating(place) {
  const stats = await Review.aggregate([
    { $match: { place: place._id } },
    {
      $group: {
        _id: "$place",
        avgRating: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    place.avgRating = stats[0].avgRating;
    place.ratingsCount = stats[0].count;
  } else {
    place.avgRating = 0;
    place.ratingsCount = 0;
  }

  await place.save();
}

// ==================== КОРИСТУВАЦЬКА ЧАСТИНА ====================

// @route   POST api/reviews/:placeId
// @desc    Створити/оновити оцінку для місця (by legacyId)
// @access  Private
router.post(
  "/:placeId",
  [auth, [check("rating", "Оцінка обов'язкова").isInt({ min: 1, max: 5 })]],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const legacyId = Number(req.params.placeId);
    const { rating } = req.body;

    try {
      const place = await Place.findOne({ legacyId });
      if (!place) {
        return res.status(404).json({ msg: "Місце не знайдено" });
      }

      let review = await Review.findOne({
        user: req.user.id,
        place: place._id,
      });

      if (review) {
        review.rating = rating;
      } else {
        review = new Review({
          user: req.user.id,
          place: place._id,
          placeLegacyId: legacyId,
          rating,
        });
      }

      await review.save();
      await recalcPlaceRating(place);

      return res.json({
        rating: review.rating,
        avgRating: place.avgRating,
        ratingsCount: place.ratingsCount,
      });
    } catch (err) {
      console.error("Error in POST /api/reviews/:placeId", err.message);
      res.status(500).send("Server error");
    }
  }
);

// @route   GET api/reviews/my/:placeId
// @desc    Отримати оцінку поточного юзера для місця
// @access  Private
router.get("/my/:placeId", auth, async (req, res) => {
  const legacyId = Number(req.params.placeId);

  try {
    const place = await Place.findOne({ legacyId });
    if (!place) {
      return res.status(404).json({ msg: "Місце не знайдено" });
    }

    const review = await Review.findOne({
      user: req.user.id,
      place: place._id,
    });

    if (!review) {
      return res.json({ rating: null });
    }

    res.json({ rating: review.rating });
  } catch (err) {
    console.error("Error in GET /api/reviews/my/:placeId", err.message);
    res.status(500).send("Server error");
  }
});

// ==================== АДМІНСЬКА ЧАСТИНА ====================

// DTO для фронта
function reviewToDto(r) {
  return {
    _id: r._id,
    kind: "review",
    rating: r.rating,
    placeLegacyId: r.placeLegacyId,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    user: r.user
      ? {
          id: r.user._id,
          name: r.user.name,
          email: r.user.email,
        }
      : null,
    place: r.place
      ? {
          id: r.place._id,
          legacyId: r.place.legacyId,
          name: r.place.name,
          sportName: r.place.sportName,
          address: r.place.address,
        }
      : null,
  };
}

// @route   GET api/reviews/admin
// @desc    Отримати всі оцінки для адмінки (з юзером і місцем)
// @access  Private/Admin
router.get("/admin", auth, admin, async (req, res) => {
  try {
    const { placeId, q, ratingMin, ratingMax, limit } = req.query;

    const filter = {};
    if (placeId) {
      filter.placeLegacyId = Number(placeId);
    }

    if (ratingMin || ratingMax) {
      filter.rating = {};
      if (ratingMin) filter.rating.$gte = Number(ratingMin);
      if (ratingMax) filter.rating.$lte = Number(ratingMax);
    }

    // простий пошук по юзеру/місцю зробимо вже після populate
    let reviewsQuery = Review.find(filter)
      .populate("user", "name email")
      .populate("place", "legacyId name sportName address")
      .sort({ createdAt: -1 });

    const lim = Number(limit) || 200;
    reviewsQuery = reviewsQuery.limit(lim);

    let reviews = await reviewsQuery.exec();

    if (q && q.trim()) {
      const text = q.trim().toLowerCase();
      reviews = reviews.filter((r) => {
        const str = [
          r.user?.name,
          r.user?.email,
          r.place?.name,
          r.place?.sportName,
          String(r.placeLegacyId),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return str.includes(text);
      });
    }

    res.json(reviews.map(reviewToDto));
  } catch (err) {
    console.error("Error in GET /api/reviews/admin", err);
    res.status(500).send("Server error");
  }
});

// @route   DELETE api/reviews/admin/:id
// @desc    Видалити оцінку (з перерахунком рейтингу місця)
// @access  Private/Admin
router.delete("/admin/:id", auth, admin, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ msg: "Оцінку не знайдено" });
    }

    const place = await Place.findById(review.place);
    if (!place) {
      await review.deleteOne();
      return res.json({ msg: "Оцінку видалено (місце не знайдено)" });
    }

    await review.deleteOne();
    await recalcPlaceRating(place);

    res.json({ msg: "Оцінку видалено та рейтинг перераховано" });
  } catch (err) {
    console.error("Error in DELETE /api/reviews/admin/:id", err);
    res.status(500).send("Server error");
  }
});

module.exports = router;
