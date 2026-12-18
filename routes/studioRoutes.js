const express = require("express");
const verifyToken = require("../middleware/verifyToken");
const studioController = require("../controllers/studioController");

const studioRoutes = express.Router();
const myStudiosRoutes = express.Router();

studioRoutes.get("/", studioController.listStudios);
studioRoutes.get("/:id", studioController.getStudio);
studioRoutes.post("/", verifyToken, studioController.createStudio);
studioRoutes.put("/:id", verifyToken, studioController.updateStudio);
studioRoutes.delete("/:id", verifyToken, studioController.deleteStudio);

myStudiosRoutes.get(
  "/my-studios",
  verifyToken,
  studioController.getMyStudios
);

module.exports = { studioRoutes, myStudiosRoutes };
