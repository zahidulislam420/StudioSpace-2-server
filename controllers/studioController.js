const { ObjectId } = require("mongodb");
const {
  getStudiosCollection,
  getWishlistCollection,
} = require("../config/db");
const { STUDIO_CATEGORIES } = require("../constants/studioCategories");

const UPDATABLE_FIELDS = [
  "title",
  "category",
  "hourlyRate",
  "securityDeposit",
  "maxCapacity",
  "location",
  "image",
  "gallery",
  "amenities",
  "overview",
  "ownerPhoto",
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isValidUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const getString = (value) =>
  typeof value === "string" ? value.trim() : "";

const validateStudioPayload = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "A studio object is required" };
  }

  const title = getString(body.title);
  const category = getString(body.category);
  const location = getString(body.location);
  const image = getString(body.image);
  const overview = getString(body.overview);

  if (!title) {
    return { error: "Title is required" };
  }
  if (!STUDIO_CATEGORIES.includes(category)) {
    return { error: "A valid studio category is required" };
  }
  if (
    typeof body.hourlyRate !== "number" ||
    !Number.isFinite(body.hourlyRate) ||
    body.hourlyRate <= 0
  ) {
    return { error: "Hourly rate must be a number greater than 0" };
  }
  if (
    typeof body.securityDeposit !== "number" ||
    !Number.isFinite(body.securityDeposit) ||
    body.securityDeposit < 0
  ) {
    return { error: "Security deposit must be a non-negative number" };
  }
  if (
    typeof body.maxCapacity !== "number" ||
    !Number.isFinite(body.maxCapacity) ||
    body.maxCapacity < 1
  ) {
    return { error: "Maximum capacity must be a number of at least 1" };
  }
  if (!location) {
    return { error: "Location is required" };
  }
  if (!isValidUrl(image)) {
    return { error: "Image must be a valid HTTP or HTTPS URL" };
  }
  if (!overview) {
    return { error: "Overview is required" };
  }

  const gallery = body.gallery === undefined ? [] : body.gallery;
  const amenities = body.amenities === undefined ? [] : body.amenities;

  if (
    !Array.isArray(gallery) ||
    gallery.some((item) => typeof item !== "string" || !item.trim())
  ) {
    return { error: "Gallery must be an array of non-empty strings" };
  }
  if (
    !Array.isArray(amenities) ||
    amenities.some((item) => typeof item !== "string" || !item.trim())
  ) {
    return { error: "Amenities must be an array of non-empty strings" };
  }

  const ownerPhoto =
    body.ownerPhoto === undefined ? "" : getString(body.ownerPhoto);
  if (body.ownerPhoto !== undefined && ownerPhoto && !isValidUrl(ownerPhoto)) {
    return { error: "Owner photo must be a valid HTTP or HTTPS URL" };
  }
  if (body.ownerPhoto !== undefined && typeof body.ownerPhoto !== "string") {
    return { error: "Owner photo must be a string" };
  }

  return {
    studio: {
      title,
      category,
      hourlyRate: body.hourlyRate,
      securityDeposit: body.securityDeposit,
      maxCapacity: body.maxCapacity,
      location,
      image,
      gallery: gallery.map((item) => item.trim()),
      amenities: amenities.map((item) => item.trim()),
      overview,
      ownerPhoto,
    },
  };
};

const parseNumberQuery = (value, name) => {
  if (value === undefined) {
    return { value: undefined };
  }
  if (typeof value !== "string" || value.trim() === "") {
    return { error: `${name} must be a valid number` };
  }

  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) {
    return { error: `${name} must be a non-negative number` };
  }

  return { value: number };
};

const parsePaginationValue = (value, name, defaultValue) => {
  if (value === undefined) {
    return { value: defaultValue };
  }
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return { error: `${name} must be a positive integer` };
  }

  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) {
    return { error: `${name} must be a positive integer` };
  }

  return { value: number };
};

const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(id);

const listStudios = async (req, res) => {
  const {
    category,
    search,
    minPrice: minPriceQuery,
    maxPrice: maxPriceQuery,
    sort = "newest",
  } = req.query;

  if (
    category !== undefined &&
    (typeof category !== "string" || !STUDIO_CATEGORIES.includes(category))
  ) {
    return res.status(400).json({
      success: false,
      message: "Category is not supported",
    });
  }
  if (search !== undefined && typeof search !== "string") {
    return res.status(400).json({
      success: false,
      message: "Search must be a string",
    });
  }

  const minPrice = parseNumberQuery(minPriceQuery, "minPrice");
  const maxPrice = parseNumberQuery(maxPriceQuery, "maxPrice");
  if (minPrice.error || maxPrice.error) {
    return res.status(400).json({
      success: false,
      message: minPrice.error || maxPrice.error,
    });
  }
  if (
    minPrice.value !== undefined &&
    maxPrice.value !== undefined &&
    minPrice.value > maxPrice.value
  ) {
    return res.status(400).json({
      success: false,
      message: "minPrice cannot be greater than maxPrice",
    });
  }

  const pageResult = parsePaginationValue(req.query.page, "page", 1);
  const limitResult = parsePaginationValue(req.query.limit, "limit", 20);
  if (pageResult.error || limitResult.error) {
    return res.status(400).json({
      success: false,
      message: pageResult.error || limitResult.error,
    });
  }

  const sortOptions = {
    newest: { createdAt: -1 },
    rating: { rating: -1, createdAt: -1 },
    "price-asc": { hourlyRate: 1 },
    "price-desc": { hourlyRate: -1 },
  };
  if (typeof sort !== "string" || !sortOptions[sort]) {
    return res.status(400).json({
      success: false,
      message: "Sort must be newest, rating, price-asc, or price-desc",
    });
  }

  const filter = {};
  if (category) {
    filter.category = category;
  }
  if (search) {
    const expression = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: expression }, { location: expression }];
  }
  if (minPrice.value !== undefined || maxPrice.value !== undefined) {
    filter.hourlyRate = {};
    if (minPrice.value !== undefined) {
      filter.hourlyRate.$gte = minPrice.value;
    }
    if (maxPrice.value !== undefined) {
      filter.hourlyRate.$lte = maxPrice.value;
    }
  }

  const page = pageResult.value;
  const limit = Math.min(limitResult.value, 100);
  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(skip)) {
    return res.status(400).json({
      success: false,
      message: "Page and limit exceed the supported range",
    });
  }

  const collection = getStudiosCollection();
  const [total, studios] = await Promise.all([
    collection.countDocuments(filter),
    collection
      .find(filter)
      .sort(sortOptions[sort])
      .skip(skip)
      .limit(limit)
      .toArray(),
  ]);

  return res.json({ success: true, total, page, studios });
};

const getStudio = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid studio ID",
    });
  }

  const studio = await getStudiosCollection().findOne({
    _id: new ObjectId(req.params.id),
  });
  if (!studio) {
    return res.status(404).json({
      success: false,
      message: "Studio not found",
    });
  }

  return res.json({
    success: true,
    message: "Studio fetched successfully",
    studio,
  });
};

const getMyStudios = async (req, res) => {
  const studios = await getStudiosCollection()
    .find({ ownerEmail: req.user.email })
    .sort({ createdAt: -1 })
    .toArray();

  return res.json({
    success: true,
    message: "Your studios fetched successfully",
    studios,
  });
};

const createStudio = async (req, res) => {
  const result = validateStudioPayload(req.body);
  if (result.error) {
    return res.status(400).json({ success: false, message: result.error });
  }

  const now = new Date();
  const studio = {
    ...result.studio,
    rating: 0,
    reviewCount: 0,
    reviews: [],
    ownerEmail: req.user.email,
    ownerName: req.user.name,
    createdAt: now,
    updatedAt: now,
  };

  const insertResult = await getStudiosCollection().insertOne(studio);
  return res.status(201).json({
    success: true,
    message: "Studio created successfully",
    studio: { ...studio, _id: insertResult.insertedId },
  });
};

const updateStudio = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid studio ID",
    });
  }

  const result = validateStudioPayload(req.body);
  if (result.error) {
    return res.status(400).json({ success: false, message: result.error });
  }

  const id = new ObjectId(req.params.id);
  const collection = getStudiosCollection();
  const existingStudio = await collection.findOne({ _id: id });
  if (!existingStudio) {
    return res.status(404).json({
      success: false,
      message: "Studio not found",
    });
  }
  if (existingStudio.ownerEmail !== req.user.email) {
    return res.status(403).json({
      success: false,
      message: "You do not own this studio",
    });
  }

  const updatedFields = {};
  for (const field of UPDATABLE_FIELDS) {
    updatedFields[field] = result.studio[field];
  }

  const updateResult = await collection.updateOne(
    { _id: id, ownerEmail: req.user.email },
    { $set: { ...updatedFields, updatedAt: new Date() } }
  );
  if (updateResult.matchedCount === 0) {
    const stillExists = await collection.findOne({ _id: id });
    return res.status(stillExists ? 403 : 404).json({
      success: false,
      message: stillExists ? "You do not own this studio" : "Studio not found",
    });
  }

  const studio = await collection.findOne({ _id: id });
  if (!studio) {
    return res.status(404).json({
      success: false,
      message: "Studio not found",
    });
  }

  return res.json({
    success: true,
    message: "Studio updated successfully",
    studio,
  });
};

const deleteStudio = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid studio ID",
    });
  }

  const id = new ObjectId(req.params.id);
  const collection = getStudiosCollection();
  const studio = await collection.findOne({ _id: id });
  if (!studio) {
    return res.status(404).json({
      success: false,
      message: "Studio not found",
    });
  }
  if (studio.ownerEmail !== req.user.email) {
    return res.status(403).json({
      success: false,
      message: "You do not own this studio",
    });
  }

  const deleteResult = await collection.deleteOne({
    _id: id,
    ownerEmail: req.user.email,
  });
  if (deleteResult.deletedCount === 0) {
    const stillExists = await collection.findOne({ _id: id });
    return res.status(stillExists ? 403 : 404).json({
      success: false,
      message: stillExists ? "You do not own this studio" : "Studio not found",
    });
  }

  await getWishlistCollection().deleteMany({ studioId: id });

  return res.json({
    success: true,
    message: "Studio deleted successfully",
  });
};

module.exports = {
  listStudios,
  getStudio,
  getMyStudios,
  createStudio,
  updateStudio,
  deleteStudio,
};
