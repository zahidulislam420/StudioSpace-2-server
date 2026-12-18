require("dotenv").config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const authRoutes = require("./routes/authRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const { studioRoutes, myStudiosRoutes } = require("./routes/studioRoutes");
const { connectDB } = require("./config/db");

const app = express();

app.set("trust proxy", 1);
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json());
app.use("/api", authRoutes);
app.use("/api", bookingRoutes);
app.use("/api", wishlistRoutes);
app.use("/api/studios", studioRoutes);
app.use("/api", myStudiosRoutes);

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.status === 400) {
    return res.status(400).json({
      success: false,
      message: "Invalid request body",
    });
  }

  console.error("API request failed:", error);
  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

if (require.main === module) {
  const port = process.env.PORT || 5000;
  connectDB()
    .then(() => {
      console.log("MongoDB connected");
      const server = app.listen(port, () => {
        console.log(`Server running on port ${port}`);
      });
      server.on("error", (error) => {
        console.error("Server failed to start:", error);
        process.exit(1);
      });
    })
    .catch((error) => {
      console.error("MongoDB connection failed:", error);
      process.exit(1);
    });
}

module.exports = app;
