const express = require("express");
const verifyToken = require("../middleware/verifyToken");
const bookingController = require("../controllers/bookingController");

const bookingRoutes = express.Router();

bookingRoutes.post("/bookings", verifyToken, bookingController.createBooking);
bookingRoutes.get(
  "/studios/:id/availability",
  bookingController.getStudioAvailability
);
bookingRoutes.get(
  "/my-bookings",
  verifyToken,
  bookingController.getMyBookings
);
bookingRoutes.patch(
  "/bookings/:id/cancel",
  verifyToken,
  bookingController.cancelBooking
);
bookingRoutes.get(
  "/host-bookings",
  verifyToken,
  bookingController.getHostBookings
);
bookingRoutes.patch(
  "/bookings/:id/status",
  verifyToken,
  bookingController.updateBookingStatus
);

module.exports = bookingRoutes;
