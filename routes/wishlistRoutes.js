const express = require("express");
const verifyToken = require("../middleware/verifyToken");
const wishlistController = require("../controllers/wishlistController");

const wishlistRoutes = express.Router();

wishlistRoutes.use(verifyToken);
wishlistRoutes.get("/wishlist/ids", wishlistController.getWishlistIds);
wishlistRoutes.get("/wishlist", wishlistController.getWishlist);
wishlistRoutes.post(
  "/wishlist/:studioId",
  wishlistController.addWishlistStudio
);
wishlistRoutes.delete(
  "/wishlist/:studioId",
  wishlistController.removeWishlistStudio
);

module.exports = wishlistRoutes;
