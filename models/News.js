// models/News.js
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const NewsSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    // Опціонально: для читабельних URL, якщо захочеш
    slug: {
      type: String,
      trim: true,
    },

    category: {
      type: String, // Напр.: "Оголошення", "Змагання", "Ремонт майданчиків"
      trim: true,
    },

    excerpt: {
      type: String, // Короткий опис, який показуємо в загальному списку
      trim: true,
    },

    content: {
      type: String, // Повний текст новини (можна рендерити окремою сторінкою)
    },

    imageUrl: {
      type: String, // Посилання на картинку (як у публічному News.jsx)
      trim: true,
    },

    isPublished: {
      type: Boolean,
      default: false,
    },

    publishedAt: {
      type: Date,
    },

    // Хто створив / відредагував
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("News", NewsSchema);
