// routes/adminSuggestions.js
const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const Suggestion = require("../models/Suggestion");
const Place = require("../models/Place");

/**
 * Допоміжна функція: отримати наступний legacyId для Place
 * (беремо максимальний і +1)
 */
async function getNextLegacyId() {
    const last = await Place.findOne().sort({ legacyId: -1 }).select("legacyId");
    return last ? last.legacyId + 1 : 1;
}

/**
 * Створити Place на основі Suggestion
 */
async function createPlaceFromSuggestion(suggestion) {
    const legacyId = await getNextLegacyId();

    const place = new Place({
        legacyId,
        name: suggestion.name,
        description: suggestion.description,
        address: suggestion.address,
        contacts: suggestion.contacts,
        workingHours: suggestion.workingHours,
        photos: [], // потім можна додати базову фотку чи дефолт
        sportName: suggestion.sportName || "",

        location: suggestion.location?.coordinates
            ? {
                type: "Point",
                coordinates: suggestion.location.coordinates, // [lng, lat]
            }
            : {
                type: "Point",
                coordinates: [35.0332161, 48.4671887], // умовний центр Дніпра як fallback
            },

        avgRating: 0,
        ratingsCount: 0,
    });

    await place.save();
    return place;
}

/**
 * DTO для фронта (щоб не тягнути зайве)
 */
function suggestionToDto(s) {
    return {
        id: s._id,
        name: s.name,
        description: s.description,
        address: s.address,
        contacts: s.contacts,
        workingHours: s.workingHours,
        sportName: s.sportName,
        status: s.status,
        adminComment: s.adminComment || "",
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        user: s.user
            ? {
                id: s.user._id,
                name: s.user.name,
                email: s.user.email,
            }
            : null,
        linkedPlace: s.place
            ? {
                id: s.place._id,
                legacyId: s.place.legacyId,
                name: s.place.name,
                sportName: s.place.sportName,
            }
            : null,
    };
}

// @route   GET /api/admin/suggestions
// @desc    Лістинг пропозицій з фільтрами статусу
// @access  Admin
router.get("/", auth, admin, async (req, res) => {
    try {
        const { status } = req.query; // 'pending' | 'approved' | 'rejected' | undefined

        const filter = {};
        if (status && ["pending", "approved", "rejected"].includes(status)) {
            filter.status = status;
        }

        const suggestions = await Suggestion.find(filter)
            .populate("user", "name email")
            .populate("linkedPlace", "legacyId name sportName")
            .sort({ createdAt: -1 });

        res.json(suggestions.map(suggestionToDto));
    } catch (err) {
        console.error("Error in GET /api/admin/suggestions", err);
        res.status(500).json({ msg: "Server error" });
    }
});

// @route   GET /api/admin/suggestions/stats
// @desc    Статистика для дешборду
// @access  Admin
router.get("/stats", auth, admin, async (req, res) => {
    try {
        const total = await Suggestion.countDocuments();
        const pending = await Suggestion.countDocuments({ status: "pending" });
        const approved = await Suggestion.countDocuments({ status: "approved" });
        const rejected = await Suggestion.countDocuments({ status: "rejected" });

        const lastSuggestions = await Suggestion.find()
            .populate("user", "name email")
            .sort({ createdAt: -1 })
            .limit(10);

        res.json({
            total,
            pending,
            approved,
            rejected,
            lastSuggestions: lastSuggestions.map(suggestionToDto),
        });
    } catch (err) {
        console.error("Error in GET /api/admin/suggestions/stats", err);
        res.status(500).json({ msg: "Server error" });
    }
});

// @route   PATCH /api/admin/suggestions/:id
// @desc    Оновити статус + коментар модератора,
//          і при першому схваленні створити Place
// @access  Admin
router.patch("/:id", auth, admin, async (req, res) => {
    try {
        const { status, adminComment } = req.body;

        const suggestion = await Suggestion.findById(req.params.id)
            .populate("user", "name email")
            .populate("linkedPlace", "legacyId name sportName");

        if (!suggestion) {
            return res.status(404).json({ msg: "Пропозицію не знайдено" });
        }

        if (status && ["pending", "approved", "rejected"].includes(status)) {
            suggestion.status = status;
        }

        if (typeof adminComment === "string") {
            suggestion.adminComment = adminComment;
        }

        // 🔑 Якщо вперше схвалюємо і ще немає linkedPlace — створюємо Place
        if (suggestion.status === "approved" && !suggestion.linkedPlace) {
            const place = await createPlaceFromSuggestion(suggestion);
            suggestion.linkedPlace = place._id;
        }

        // await suggestion.save();

        // const populated = await suggestion
        //   .populate("linkedPlace", "legacyId name sportName")
        //   .execPopulate?.(); // для старих версій mongoose; якщо нова — populate вище вже достатньо

        // res.json(suggestionToDto(populated || suggestion));
        await suggestion.save();

        // ⚠️ populate на документі — по черзі або масивом
        await suggestion.populate([
            { path: "user", select: "name email createdAt" },
            { path: "place", select: "legacyId name" },
        ]);

        res.json(suggestion);

    } catch (err) {
        console.error("Error in PATCH /api/admin/suggestions/:id", err);
        res.status(500).json({ msg: "Server error" });
    }
});

module.exports = router;
