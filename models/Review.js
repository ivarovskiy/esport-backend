const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ReviewSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    place: {
      type: Schema.Types.ObjectId,
      ref: "Place",
      required: true,
    },
    // Щоб зручно матчити зі старими placeId = Number
    placeLegacyId: {
      type: Number,
      required: true,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      required: true,
    },
  },
  { timestamps: true }
);

// один юзер — одна оцінка на місце
ReviewSchema.index({ user: 1, place: 1 }, { unique: true });

module.exports = mongoose.model("Review", ReviewSchema);
