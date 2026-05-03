const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const authRoutes = require("./routes/authRoutes");
const searchRoutes = require("./routes/searchRoutes");
const aiRoutes = require("./routes/aiRoutes");

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/ai", aiRoutes);

app.get("/", (req, res) => {
  res.send("Healthcare API is running...");
});

// Database connection
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

if (MONGODB_URI) {
  mongoose
    .connect(MONGODB_URI)
    .then(() => {
      console.log("Connected to MongoDB");
      app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
      });
    })
    .catch((err) => {
      console.error("MongoDB connection error:", err.message);
      // Fallback: start server without DB for prototyping
      app.listen(PORT, () => console.log(`Server running on port ${PORT} (no DB)`));
    });
} else {
  console.warn("MONGODB_URI not found in .env, database operations will fail.");
  app.listen(PORT, () => console.log(`Server running on port ${PORT} (no DB)`));
}
