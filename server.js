const express = require('express');
const connectDB = require('./config/db');
const cors = require('cors');
const path = require("path");

const app = express();

connectDB();

app.use(express.json());
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

app.use(cors({
  origin: CLIENT_URL,
}));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/places', require('./routes/places'));
app.use('/api/sports', require('./routes/sports'));
app.use("/api/reviews", require("./routes/reviews"));
app.use("/api/suggestions", require("./routes/suggestions"));
app.use("/api/admin/suggestions", require("./routes/adminSuggestions"));
app.use("/api/news", require("./routes/news"));
app.use('/api/profile', require('./routes/profile'));
app.use("/api/favorites", require("./routes/favorites"));
app.use("/api/admin/activity", require("./routes/adminActivity"));
app.use("/api/admin/places", require("./routes/adminPlaces"));
app.use("/api/admin/users", require("./routes/adminUsers"));

// Статика для завантажених файлів
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
