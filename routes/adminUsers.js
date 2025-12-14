// routes/adminUsers.js
const express = require("express");
const router = express.Router();
const { check, validationResult } = require("express-validator");

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const superadmin = require("../middleware/superadmin");
const User = require("../models/User");

function userToDto(u) {
  return {
    id: u._id,
    name: u.name,
    email: u.email,
    role: u.role || "user",
    isBlocked: !!u.isBlocked,
    createdAt: u.createdAt || u.date || null,
  };
}

// 🔹 Лістинг – доступний і admin, і superadmin
router.get("/", auth, admin, async (req, res) => {
  try {
    const { role, q } = req.query;

    const filter = {};
    if (role && ["user", "admin", "superadmin"].includes(role)) {
      filter.role = role;
    }

    let users = await User.find(filter)
      .sort({ date: -1 })
      .select("name email role isBlocked date createdAt");

    if (q && q.trim()) {
      const text = q.trim().toLowerCase();
      users = users.filter((u) => {
        const s = [u.name, u.email].filter(Boolean).join(" ").toLowerCase();
        return s.includes(text);
      });
    }

    res.json(users.map(userToDto));
  } catch (err) {
    console.error("Error in GET /api/admin/users", err);
    res.status(500).json({ msg: "Server error" });
  }
});

// 🔹 PATCH — доступ для admin, але з обмеженнями на зміну ролі
router.patch(
  "/:id",
  [
    auth,
    admin, // сюди потрапляють і admin, і superadmin
    [
      check("role")
        .optional()
        .isIn(["user", "admin", "superadmin"])
        .withMessage("Некоректна роль"),
      check("isBlocked")
        .optional()
        .isBoolean()
        .withMessage("isBlocked має бути булевим"),
    ],
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { role, isBlocked } = req.body;
    const currentUserRole = req.user.role;

    try {
      const user = await User.findById(req.params.id);
      if (!user) {
        return res.status(404).json({ msg: "Користувача не знайдено" });
      }

      // 🧷 Логіка ролей:
      // 1) Якщо просять змінити role — це може зробити ТІЛЬКИ superadmin
      if (role && role !== user.role) {
        if (currentUserRole !== "superadmin") {
          return res.status(403).json({
            msg: "Тільки супер-адміністратор може змінювати ролі користувачів",
          });
        }

        // Не даємо єдиному superadmin'у зняти роль з самого себе (опціонально)
        if (
          user._id.toString() === req.user.id.toString() &&
          role !== "superadmin"
        ) {
          return res.status(400).json({
            msg: "Не можна забрати роль superadmin у самого себе",
          });
        }

        user.role = role;
      }

      // 2) Блокувати/розблокувати може і admin, і superadmin
      if (typeof isBlocked === "boolean") {
        user.isBlocked = isBlocked;
      }

      await user.save();

      res.json(userToDto(user));
    } catch (err) {
      console.error("Error in PATCH /api/admin/users/:id", err);
      res.status(500).json({ msg: "Server error" });
    }
  }
);

module.exports = router;
