// models/Suggestion.js
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const SuggestionSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // базові поля місця
    name: {
      type: String,
      required: true,
    },
    description: String,
    address: String,
    contacts: String,
    workingHours: String,

    // вид спорту (строка, але вже з нормального довідника)
    sportName: String,

    // опціонально — координати
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [lng, lat]
        default: undefined,
      },
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },

    adminComment: String,

    // 🔗 посилання на створене місце (якщо вже конвертовано в Place)
    place: {
      type: Schema.Types.ObjectId,
      ref: "Place",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Suggestion", SuggestionSchema);
