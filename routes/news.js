const path = require("path");
const fs = require("fs");
const multer = require("multer");

// Папка для новин
const newsUploadsDir = path.join(__dirname, "..", "uploads", "news");
fs.mkdirSync(newsUploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, newsUploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname); // .jpg, .png ...
    const base = path.basename(file.originalname, ext).replace(/\s+/g, "_");
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `${base}-${unique}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) cb(null, true);
  else cb(new Error("Дозволено завантажувати лише зображення"), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});


const express = require("express");
const router = express.Router();
const { check, validationResult } = require("express-validator");

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const News = require("../models/News");

// ===================== ПУБЛІЧНА ЧАСТИНА =====================

// @route   GET api/news
// @desc    Отримати опубліковані новини для публічної частини
// @access  Public
router.get("/", async (req, res) => {
  try {
    const { limit } = req.query;
    const lim = Number(limit) || 50;

    const news = await News.find({ isPublished: true })
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(lim)
      .select("title category imageUrl excerpt publishedAt createdAt");

    res.json(news);
  } catch (err) {
    console.error("Error in GET /api/news", err);
    res.status(500).send("Server error");
  }
});

// @route   GET api/news/:id
// @desc    Отримати одну новину (лише опубліковану)
// @access  Public
router.get("/:id", async (req, res) => {
  try {
    const item = await News.findOne({
      _id: req.params.id,
      isPublished: true,
    });

    if (!item) {
      return res.status(404).json({ msg: "Новину не знайдено" });
    }

    res.json(item);
  } catch (err) {
    console.error("Error in GET /api/news/:id", err);
    res.status(500).send("Server error");
  }
});

// ===================== АДМІНСЬКА ЧАСТИНА =====================

// DTO для фронта адмінки
function newsToDto(n) {
  return {
    _id: n._id,
    title: n.title,
    slug: n.slug,
    category: n.category,
    excerpt: n.excerpt,
    content: n.content,
    imageUrl: n.imageUrl,
    isPublished: n.isPublished,
    publishedAt: n.publishedAt,
    createdAt: n.createdAt,
    updatedAt: n.updatedAt,
  };
}

// @route   GET api/news/admin
// @desc    Список новин для адмінки (з фільтрами)
// @access  Private/Admin
router.get("/admin/all", auth, admin, async (req, res) => {
  try {
    const { q, status } = req.query;
    const filter = {};

    if (status === "published") {
      filter.isPublished = true;
    } else if (status === "draft") {
      filter.isPublished = false;
    }

    let query = News.find(filter).sort({
      createdAt: -1,
    });

    let items = await query.exec();

    if (q && q.trim()) {
      const text = q.trim().toLowerCase();
      items = items.filter((n) => {
        const s = [n.title, n.excerpt, n.category]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return s.includes(text);
      });
    }

    res.json(items.map(newsToDto));
  } catch (err) {
    console.error("Error in GET /api/news/admin/all", err);
    res.status(500).send("Server error");
  }
});

// @route   POST api/news/admin/upload-image
// @desc    Завантажити картинку для новини, повернути URL
// @access  Private/Admin
router.post(
  "/admin/upload-image",
  auth,
  admin,
  upload.single("image"),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({ msg: "Файл не передано" });
    }

    // Формуємо абсолютний URL до картинки
    const fileUrl = `${req.protocol}://${req.get("host")}/uploads/news/${req.file.filename}`;

    return res.status(201).json({ imageUrl: fileUrl });
  }
);

// @route   POST api/news/admin
// @desc    Створити новину
// @access  Private/Admin
router.post(
  "/admin",
  [
    auth,
    admin,
    [
      check("title", "Заголовок є обов'язковим").not().isEmpty(),
      check("excerpt", "Короткий опис є обов'язковим").not().isEmpty(),
    ],
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title,
      slug,
      category,
      excerpt,
      content,
      imageUrl,
      isPublished,
      publishedAt,
    } = req.body;

    try {
      const news = new News({
        title,
        slug: slug || null,
        category: category || "",
        excerpt,
        content: content || "",
        imageUrl: imageUrl || "",
        isPublished: Boolean(isPublished),
        createdBy: req.user.id,
      });

      if (news.isPublished) {
        news.publishedAt = publishedAt ? new Date(publishedAt) : new Date();
      }

      await news.save();

      res.status(201).json(newsToDto(news));
    } catch (err) {
      console.error("Error in POST /api/news/admin", err);
      res.status(500).send("Server error");
    }
  }
);

// @route   PUT api/news/admin/:id
// @desc    Оновити новину
// @access  Private/Admin
router.put(
  "/admin/:id",
  [
    auth,
    admin,
    [
      check("title", "Заголовок є обов'язковим").not().isEmpty(),
      check("excerpt", "Короткий опис є обов'язковим").not().isEmpty(),
    ],
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title,
      slug,
      category,
      excerpt,
      content,
      imageUrl,
      isPublished,
      publishedAt,
    } = req.body;

    try {
      const news = await News.findById(req.params.id);
      if (!news) {
        return res.status(404).json({ msg: "Новину не знайдено" });
      }

      news.title = title;
      news.slug = slug || null;
      news.category = category || "";
      news.excerpt = excerpt;
      news.content = content || "";
      news.imageUrl = imageUrl || "";
      const prevPublished = news.isPublished;

      news.isPublished = Boolean(isPublished);

      if (news.isPublished && !prevPublished) {
        // тільки-но опубліковано
        news.publishedAt = publishedAt
          ? new Date(publishedAt)
          : news.publishedAt || new Date();
      } else if (!news.isPublished) {
        // якщо зняли з публікації — можна або залишити дату, або очистити
        // залишимо, щоб не втрачати історію
      } else if (news.isPublished && publishedAt) {
        // редагування дати вручну
        news.publishedAt = new Date(publishedAt);
      }

      news.updatedBy = req.user.id;

      await news.save();

      res.json(newsToDto(news));
    } catch (err) {
      console.error("Error in PUT /api/news/admin/:id", err);
      res.status(500).send("Server error");
    }
  }
);

// @route   DELETE api/news/admin/:id
// @desc    Видалити новину
// @access  Private/Admin
router.delete("/admin/:id", auth, admin, async (req, res) => {
  try {
    const news = await News.findById(req.params.id);
    if (!news) {
      return res.status(404).json({ msg: "Новину не знайдено" });
    }

    await news.deleteOne();

    res.json({ msg: "Новину видалено" });
  } catch (err) {
    console.error("Error in DELETE /api/news/admin/:id", err);
    res.status(500).send("Server error");
  }
});

module.exports = router;
