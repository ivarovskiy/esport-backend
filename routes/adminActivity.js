// routes/adminActivity.js
const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const Comment = require("../models/Comment"); // назву підлаштуй під свій проект
const Review = require("../models/Review");   // те саме
const Place = require("../models/Place");

/**
 * GET /api/admin/activity/recent?limit=20
 * Останні дії користувачів: коментарі + оцінки
 */
router.get("/recent", auth, admin, async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 50);

    const [commentsRaw, reviewsRaw] = await Promise.all([
      Comment.find()
        .sort({ date: -1 })
        .limit(limit)
        .populate("user", "name email")
        .populate("place", "legacyId name sportName"),
      Review.find()
        .sort({ date: -1 })
        .limit(limit)
        .populate("user", "name email")
        .populate("place", "legacyId name sportName"),
    ]);

    const commentActivities = commentsRaw.map((c) => ({
      id: c._id,
      type: "comment",
      createdAt: c.createdAt || c.date, // на всякий випадок, якщо ти зберігаєш date
      user: c.user
        ? {
            id: c.user._id,
            name: c.user.name,
            email: c.user.email,
          }
        : null,
      place: c.place
        ? {
            id: c.place._id,
            legacyId: c.place.legacyId,
            name: c.place.name,
            sportName: c.place.sportName,
          }
        : null,
      text: c.text || "",
    }));

    const ratingActivities = reviewsRaw.map((r) => ({
      id: r._id,
      type: "rating",
      createdAt: r.createdAt || r.date || new Date(),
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
          }
        : null,
      rating: typeof r.rating === "number" ? r.rating : null,
    }));

    const all = [...commentActivities, ...ratingActivities]
      .sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      )
      .slice(0, limit);

    res.json(all);
  } catch (err) {
    console.error("Error in GET /api/admin/activity/recent", err);
    res.status(500).json({ msg: "Server error" });
  }
});

module.exports = router;
