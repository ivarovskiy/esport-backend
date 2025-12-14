const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const CommentSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  placeId: {
    type: Number,
    required: true
  },
  text: {
    type: String,
    required: true
  },
  date: {
    type: Date,
    default: Date.now
  },
  place: {
    type: Schema.Types.ObjectId,
    ref: "Place",
  },
  placeLegacyId: {
    type: Number,
    required: true,
  },
});

module.exports = mongoose.model('Comment', CommentSchema);
