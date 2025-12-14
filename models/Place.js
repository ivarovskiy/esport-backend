// models/Place.js
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const PlaceSchema = new Schema(
  {
    // Це буде відповідати старому placeId / id з JSON
    legacyId: {
      type: Number,
      required: true,
      unique: true,
    },

    name: {
      type: String,
      required: true,
    },

    description: {
      type: String,
    },

    address: {
      type: String,
    },

    contacts: {
      type: String,
    },

    workingHours: {
      type: String,
    },

    photos: [
      {
        type: String,
      },
    ],

    // Геолокація (замість окремого markers.json)
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        // [lng, lat]
        type: [Number],
        required: true,
      },
    },

    lat: Number,
    lng: Number,

    // Вид спорту (тимчасово як строка, потім прив’яжемо до Sport)
    sportName: {
      type: String,
    },

    // Агрегований рейтинг (під майбутню “нормальну систему оцінок”)
    avgRating: {
      type: Number,
      default: 0,
    },
    ratingsCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

PlaceSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("Place", PlaceSchema);
