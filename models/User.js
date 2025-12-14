const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'superadmin'],
    default: 'user',
  },

  // нове:
  avatarUrl: {
    type: String,
  },

  isBlocked: {
    type: Boolean,
    default: false,
  },

  favoriteSports: {
    type: [String], // ["Футбол", "Плавання"]
    default: [],
  },

  notificationSettings: {
    emailOnSuggestionStatus: {
      type: Boolean,
      default: true,
    },
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('User', UserSchema);
