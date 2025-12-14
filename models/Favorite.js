const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const FavoriteSchema = new Schema(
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
    placeLegacyId: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

// один юзер — одне "обране" на місце
FavoriteSchema.index({ user: 1, place: 1 }, { unique: true });

module.exports = mongoose.model("Favorite", FavoriteSchema);
