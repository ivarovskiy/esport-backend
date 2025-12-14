// routes/comments.js
const express = require("express");
const router = express.Router();
const { check, validationResult } = require("express-validator");

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const Comment = require("../models/Comment");
const User = require("../models/User");
const Place = require("../models/Place");

// ==================== ПУБЛІЧНА ЧАСТИНА ====================

// @route    GET api/comments/:placeId
// @desc     Get comments for a place (by legacyId)
// @access   Public
router.get("/:placeId", async (req, res) => {
  try {
    const placeLegacyId = Number(req.params.placeId);

    const comments = await Comment.find({ placeId: placeLegacyId })
      .populate("user", ["name", "email"])
      .sort({ date: -1 });

    res.json(comments);
  } catch (err) {
    console.error("Error in GET /api/comments/:placeId", err.message);
    res.status(500).send("Server error");
  }
});

// @route    POST api/comments/:placeId
// @desc     Create a comment for a place
// @access   Private
router.post(
  "/:placeId",
  [auth, [check("text", "Text is required").not().isEmpty()]],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const user = await User.findById(req.user.id).select("-password");
      if (!user) {
        return res.status(400).json({ msg: "Користувача не знайдено" });
      }

      const placeLegacyId = Number(req.params.placeId);
      const place = await Place.findOne({ legacyId: placeLegacyId });

      const newComment = new Comment({
        text: req.body.text,
        user: req.user.id,
        place: place._id,
        placeLegacyId: placeLegacyId,
      });

      const comment = await newComment.save();
      const populated = await comment.populate("user", ["name", "email"]);

      res.json(populated);
    } catch (err) {
      console.error("Error in POST /api/comments/:placeId", err.message);
      res.status(500).send("Server error");
    }
  }
);

// ==================== АДМІНСЬКА ЧАСТИНА ====================

// DTO
function commentToDto(c, placeMap) {
  const place = placeMap.get(c.placeId) || null;

  return {
    _id: c._id,
    kind: "comment",
    text: c.text,
    rating: null,
    placeLegacyId: c.placeId,
    createdAt: c.date,
    updatedAt: c.date,
    user: c.user
      ? {
        id: c.user._id,
        name: c.user.name,
        email: c.user.email,
      }
      : null,
    place: place
      ? {
        id: place._id,
        legacyId: place.legacyId,
        name: place.name,
        sportName: place.sportName,
        address: place.address,
      }
      : null,
  };
}

// @route   GET api/comments/admin
// @desc    Лістинг коментарів для адмінки
// @access  Private/Admin
router.get("/admin/all", auth, admin, async (req, res) => {
  try {
    const { placeId, q, limit } = req.query;

    const filter = {};
    if (placeId) {
      filter.placeId = Number(placeId);
    }

    let commentsQuery = Comment.find(filter)
      .populate("user", "name email")
      .sort({ date: -1 });

    const lim = Number(limit) || 200;
    commentsQuery = commentsQuery.limit(lim);

    let comments = await commentsQuery.exec();

    if (q && q.trim()) {
      const text = q.trim().toLowerCase();
      comments = comments.filter((c) => {
        const str = [
          c.text,
          c.user?.name,
          c.user?.email,
          String(c.placeId),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return str.includes(text);
      });
    }

    // підтягуємо Places по legacyId
    const legacyIds = [...new Set(comments.map((c) => c.placeId))];
    const places = await Place.find({
      legacyId: { $in: legacyIds },
    }).select("legacyId name sportName address");

    const placeMap = new Map();
    places.forEach((p) => {
      placeMap.set(p.legacyId, p);
    });

    res.json(comments.map((c) => commentToDto(c, placeMap)));
  } catch (err) {
    console.error("Error in GET /api/comments/admin/all", err);
    res.status(500).send("Server error");
  }
});

// @route   DELETE api/comments/admin/:id
// @desc    Видалити коментар
// @access  Private/Admin
router.delete("/admin/:id", auth, admin, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ msg: "Коментар не знайдено" });
    }

    await comment.deleteOne();
    res.json({ msg: "Коментар видалено" });
  } catch (err) {
    console.error("Error in DELETE /api/comments/admin/:id", err);
    res.status(500).send("Server error");
  }
});

module.exports = router;
