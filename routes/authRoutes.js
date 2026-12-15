const express = require("express");
const verifyToken = require("../middleware/verifyToken");

const router = express.Router();

router.get("/me", verifyToken, (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

module.exports = router;
