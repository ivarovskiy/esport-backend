// models/Sport.js
const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const SportSchema = new Schema({
  name: {
    type: String,
    required: true,         // "Плавання", "Легка Атлетика"
  },
  category: {
    type: String,
    required: true,         // "Індивідуальні" / "Командні"
  },
  subspecies: [
    {
      type: String,         // "Біг", "Пляжний волейбол", ...
    },
  ],
});

module.exports = mongoose.model("Sport", SportSchema);
