// routes/profile.js
const express = require("express");
const router = express.Router();
const { check, validationResult } = require("express-validator");

const auth = require("../middleware/auth");
const User = require("../models/User");
const Place = require("../models/Place");
const Comment = require("../models/Comment");
const Review = require("../models/Review");
const Suggestion = require("../models/Suggestion");
const Favorite = require("../models/Favorite");

// @route   GET api/profile/me
// @desc    Профіль + активність
// @access  Private
router.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ msg: "Користувача не знайдено" });
    }

    const reviews = await Review.find({ user: req.user.id })
      .populate({ path: "place", select: "name legacyId sportName" })
      .sort({ createdAt: -1 })
      .limit(30);

    const comments = await Comment.find({ user: req.user.id })
      .sort({ date: -1 })
      .limit(30);

    const legacyIds = [
      ...new Set(comments.map((c) => c.placeId).filter((id) => id != null)),
    ];

    const placesByLegacy = {};
    if (legacyIds.length > 0) {
      const places = await Place.find({ legacyId: { $in: legacyIds } }).select(
        "legacyId name sportName"
      );
      places.forEach((p) => {
        placesByLegacy[p.legacyId] = {
          name: p.name,
          sportName: p.sportName,
        };
      });
    }

    const commentsDto = comments.map((c) => ({
      id: c._id,
      text: c.text,
      date: c.date,
      placeId: c.placeId,
      placeName: placesByLegacy[c.placeId]?.name || null,
      sportName: placesByLegacy[c.placeId]?.sportName || null,
    }));

    const suggestions = await Suggestion.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(30);

    const favorites = await Favorite.find({ user: req.user.id })
      .populate("place", "name legacyId sportName")
      .sort({ createdAt: -1 });

    const reviewsDto = reviews.map((r) => ({
      id: r._id,
      rating: r.rating,
      date: r.createdAt,
      placeId: r.place?.legacyId || null,
      placeName: r.place?.name || null,
      sportName: r.place?.sportName || null,
    }));

    const suggestionsDto = suggestions.map((s) => ({
      id: s._id,
      name: s.name,
      sportName: s.sportName,
      status: s.status,
      createdAt: s.createdAt,
    }));

    const favoritesDto = favorites.map((f) => ({
      id: f.placeLegacyId,
      placeName: f.place?.name || null,
      sportName: f.place?.sportName || null,
      createdAt: f.createdAt,
    }));

    return res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        avatarUrl: user.avatarUrl || "",
        favoriteSports: user.favoriteSports || [],
        notificationSettings:
          user.notificationSettings || { emailOnSuggestionStatus: true },
      },
      stats: {
        reviewsCount: reviews.length,
        commentsCount: comments.length,
        suggestionsCount: suggestions.length,
        favoritesCount: favorites.length,
      },
      reviews: reviewsDto,
      comments: commentsDto,
      suggestions: suggestionsDto,
      favorites: favoritesDto,
    });
  } catch (err) {
    console.error("Error in GET /api/profile/me", err);
    res.status(500).send("Server error");
  }
});

// @route   PATCH api/profile/me
// @desc    Оновити профіль (ім'я, аватар, улюблені види спорту, налаштування)
// @access  Private
router.patch(
  "/me",
  [
    auth,
    [
      check("name", "Ім'я не може бути порожнім").optional().not().isEmpty(),
      check("favoriteSports", "favoriteSports має бути масивом")
        .optional()
        .isArray(),
      check("avatarUrl", "avatarUrl має бути рядком").optional().isString(),
      check(
        "emailOnSuggestionStatus",
        "emailOnSuggestionStatus має бути булевим"
      )
        .optional()
        .isBoolean(),
    ],
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name,
      avatarUrl,
      favoriteSports,
      emailOnSuggestionStatus,
    } = req.body;

    try {
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ msg: "Користувача не знайдено" });
      }

      if (typeof name === "string") {
        user.name = name;
      }
      if (typeof avatarUrl === "string") {
        user.avatarUrl = avatarUrl;
      }
      if (Array.isArray(favoriteSports)) {
        user.favoriteSports = favoriteSports;
      }

      if (typeof emailOnSuggestionStatus === "boolean") {
        user.notificationSettings = user.notificationSettings || {};
        user.notificationSettings.emailOnSuggestionStatus =
          emailOnSuggestionStatus;
      }

      await user.save();

      res.json({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl || "",
        favoriteSports: user.favoriteSports || [],
        notificationSettings:
          user.notificationSettings || { emailOnSuggestionStatus: true },
      });
    } catch (err) {
      console.error("Error in PATCH /api/profile/me", err);
      res.status(500).send("Server error");
    }
  }
);

module.exports = router;
