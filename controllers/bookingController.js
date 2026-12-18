const { ObjectId } = require("mongodb");
const {
  getBookingsCollection,
  getStudiosCollection,
} = require("../config/db");
const { timeToMinutes, doTimesOverlap } = require("../utils/time");

const BOOKABLE_STATUSES = ["Pending", "Confirmed"];
const HOST_STATUSES = ["Confirmed", "Cancelled", "Completed"];

const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(id);

const isValidDate = (date) => {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
};

const isValidTime = (time) =>
  typeof time === "string" &&
  /^([01]\d|2[0-3]):[0-5]\d$/.test(time) &&
  Number(time.slice(-2)) % 30 === 0;

const validateBookingWindow = (date, startTime, endTime) => {
  if (!isValidDate(date)) {
    return "Date must be a valid YYYY-MM-DD date";
  }

  const today = new Date().toISOString().slice(0, 10);
  if (date < today) {
    return "Date cannot be in the past";
  }

  if (!isValidTime(startTime) || !isValidTime(endTime)) {
    return "Start and end times must be valid HH:mm times on 30-minute steps";
  }

  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (end <= start) {
    return "End time must be later than start time";
  }

  const durationMinutes = end - start;
  if (durationMinutes < 60) {
    return "Bookings must be at least 1 hour";
  }
  if (durationMinutes > 12 * 60) {
    return "Bookings cannot exceed 12 hours";
  }

  return null;
};

const findOverlappingBooking = async ({
  studioId,
  date,
  startTime,
  endTime,
  statuses,
  userEmail,
  excludeId,
}) => {
  const filter = { studioId, date, status: { $in: statuses } };
  if (userEmail !== undefined) {
    filter.userEmail = userEmail;
  }
  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  const candidates = await getBookingsCollection()
    .find(filter, { projection: { startTime: 1, endTime: 1 } })
    .toArray();

  return candidates.find((booking) =>
    doTimesOverlap(booking.startTime, booking.endTime, startTime, endTime)
  );
};

const getOverlapMessage = (booking) =>
  `This time slot is already booked (${booking.startTime}-${booking.endTime}). Please choose another time.`;

const createBooking = async (req, res) => {
  const { studioId: studioIdInput, date, startTime, endTime } = req.body || {};
  if (typeof studioIdInput !== "string" || !isValidObjectId(studioIdInput)) {
    return res.status(400).json({
      success: false,
      message: "A valid studioId is required",
    });
  }

  const validationError = validateBookingWindow(date, startTime, endTime);
  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  const studioId = new ObjectId(studioIdInput);
  const studio = await getStudiosCollection().findOne({ _id: studioId });
  if (!studio) {
    return res.status(404).json({
      success: false,
      message: "Studio not found",
    });
  }

  if (studio.ownerEmail === req.user.email) {
    return res.status(403).json({
      success: false,
      message: "You cannot book your own studio",
    });
  }

  const hours = (timeToMinutes(endTime) - timeToMinutes(startTime)) / 60;
  const hourlyRate = studio.hourlyRate;
  const securityDeposit = studio.securityDeposit;
  if (
    typeof hourlyRate !== "number" ||
    !Number.isFinite(hourlyRate) ||
    typeof securityDeposit !== "number" ||
    !Number.isFinite(securityDeposit)
  ) {
    throw new Error("Studio has invalid booking prices");
  }
  const rentalTotal = hours * hourlyRate;
  const totalPrice = rentalTotal + securityDeposit;

  const confirmedOverlap = await findOverlappingBooking({
    studioId,
    date,
    startTime,
    endTime,
    statuses: ["Confirmed"],
  });
  if (confirmedOverlap) {
    return res.status(409).json({
      success: false,
      message: getOverlapMessage(confirmedOverlap),
    });
  }

  const duplicate = await findOverlappingBooking({
    studioId,
    date,
    startTime,
    endTime,
    statuses: BOOKABLE_STATUSES,
    userEmail: req.user.email,
  });
  if (duplicate) {
    return res.status(409).json({
      success: false,
      message: "You already have a pending or confirmed booking that overlaps this time slot",
    });
  }

  const now = new Date();
  const booking = {
    studioId,
    studioTitle: studio.title,
    studioImage: studio.image,
    studioOwnerEmail: studio.ownerEmail,
    userEmail: req.user.email,
    userName: req.user.name,
    date,
    startTime,
    endTime,
    hours,
    hourlyRate,
    rentalTotal,
    securityDeposit,
    totalPrice,
    status: "Pending",
    createdAt: now,
    updatedAt: now,
  };

  const result = await getBookingsCollection().insertOne(booking);
  return res.status(201).json({
    success: true,
    message: "Booking created successfully",
    booking: { ...booking, _id: result.insertedId },
  });
};

const getStudioAvailability = async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid studio ID",
    });
  }
  if (!isValidDate(req.query.date)) {
    return res.status(400).json({
      success: false,
      message: "Date must be a valid YYYY-MM-DD date",
    });
  }

  const bookedSlots = await getBookingsCollection()
    .find(
      {
        studioId: new ObjectId(id),
        date: req.query.date,
        status: "Confirmed",
      },
      { projection: { _id: 0, startTime: 1, endTime: 1 } }
    )
    .sort({ startTime: 1 })
    .toArray();

  return res.json({
    success: true,
    date: req.query.date,
    bookedSlots,
  });
};

const getMyBookings = async (req, res) => {
  const bookings = await getBookingsCollection()
    .find({ userEmail: req.user.email })
    .sort({ createdAt: -1 })
    .toArray();

  return res.json({
    success: true,
    message: "Your bookings fetched successfully",
    bookings,
  });
};

const cancelBooking = async (req, res) => {
  const id = req.params.id;
  if (!isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID",
    });
  }

  const collection = getBookingsCollection();
  const booking = await collection.findOne({ _id: new ObjectId(id) });
  if (!booking) {
    return res.status(404).json({
      success: false,
      message: "Booking not found",
    });
  }
  if (booking.userEmail !== req.user.email) {
    return res.status(403).json({
      success: false,
      message: "You can only cancel your own bookings",
    });
  }
  if (booking.status !== "Pending") {
    return res.status(400).json({
      success: false,
      message: "Only pending bookings can be cancelled",
    });
  }

  const updatedAt = new Date();
  const updateResult = await collection.updateOne(
    { _id: booking._id, userEmail: req.user.email, status: "Pending" },
    { $set: { status: "Cancelled", updatedAt } }
  );
  if (updateResult.matchedCount === 0) {
    const currentBooking = await collection.findOne({ _id: booking._id });
    if (!currentBooking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }
    if (currentBooking.userEmail !== req.user.email) {
      return res.status(403).json({
        success: false,
        message: "You can only cancel your own bookings",
      });
    }
    return res.status(400).json({
      success: false,
      message: "Only pending bookings can be cancelled",
    });
  }

  return res.json({
    success: true,
    message: "Booking cancelled successfully",
  });
};

const getHostBookings = async (req, res) => {
  const bookings = await getBookingsCollection()
    .find({ studioOwnerEmail: req.user.email })
    .sort({ createdAt: -1 })
    .toArray();

  return res.json({
    success: true,
    message: "Host bookings fetched successfully",
    bookings,
  });
};

const updateBookingStatus = async (req, res) => {
  const id = req.params.id;
  if (!isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID",
    });
  }

  const { status } = req.body || {};
  if (typeof status !== "string" || !HOST_STATUSES.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Status must be "Confirmed", "Cancelled", or "Completed"',
    });
  }

  const collection = getBookingsCollection();
  const booking = await collection.findOne({ _id: new ObjectId(id) });
  if (!booking) {
    return res.status(404).json({
      success: false,
      message: "Booking not found",
    });
  }
  if (booking.studioOwnerEmail !== req.user.email) {
    return res.status(403).json({
      success: false,
      message: "Only the studio owner can update this booking",
    });
  }

  const allowedTransitions = {
    Pending: ["Confirmed", "Cancelled"],
    Confirmed: ["Completed", "Cancelled"],
  };
  if (!(allowedTransitions[booking.status] || []).includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Cannot change booking status from ${booking.status} to ${status}`,
    });
  }

  if (status === "Confirmed") {
    const overlap = await findOverlappingBooking({
      studioId: booking.studioId,
      date: booking.date,
      startTime: booking.startTime,
      endTime: booking.endTime,
      statuses: ["Confirmed"],
      excludeId: booking._id,
    });
    if (overlap) {
      return res.status(409).json({
        success: false,
        message: `Cannot confirm this booking because it overlaps an existing confirmed booking (${overlap.startTime}-${overlap.endTime}).`,
      });
    }
  }

  const updatedAt = new Date();
  const updateResult = await collection.updateOne(
    {
      _id: booking._id,
      studioOwnerEmail: req.user.email,
      status: booking.status,
    },
    { $set: { status, updatedAt } }
  );
  if (updateResult.matchedCount === 0) {
    return res.status(409).json({
      success: false,
      message: "Booking status changed before this update could be applied",
    });
  }

  const updatedBooking = await collection.findOne({ _id: booking._id });
  return res.json({
    success: true,
    message: "Booking status updated successfully",
    booking: updatedBooking,
  });
};

module.exports = {
  createBooking,
  getStudioAvailability,
  getMyBookings,
  cancelBooking,
  getHostBookings,
  updateBookingStatus,
};
