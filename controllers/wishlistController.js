const { ObjectId } = require("mongodb");
const {
  getStudiosCollection,
  getWishlistCollection,
} = require("../config/db");

const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(id);

const getWishlistIds = async (req, res) => {
  const entries = await getWishlistCollection()
    .find({ userEmail: req.user.email }, { projection: { _id: 0, studioId: 1 } })
    .toArray();

  return res.json({
    success: true,
    message: "Wishlist IDs fetched successfully",
    ids: entries.map((entry) => entry.studioId.toString()),
  });
};

const getWishlist = async (req, res) => {
  const studios = await getWishlistCollection()
    .aggregate([
      { $match: { userEmail: req.user.email } },
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: "studios",
          localField: "studioId",
          foreignField: "_id",
          as: "studio",
        },
      },
      { $unwind: "$studio" },
      { $replaceRoot: { newRoot: "$studio" } },
    ])
    .toArray();

  return res.json({
    success: true,
    message: "Wishlist fetched successfully",
    studios,
  });
};

const addWishlistStudio = async (req, res) => {
  const { studioId: studioIdInput } = req.params;
  if (!isValidObjectId(studioIdInput)) {
    return res.status(400).json({
      success: false,
      message: "Invalid studio ID",
    });
  }

  const studioId = new ObjectId(studioIdInput);
  const studio = await getStudiosCollection().findOne({ _id: studioId });
  if (!studio) {
    return res.status(404).json({
      success: false,
      message: "Studio not found",
    });
  }

  try {
    await getWishlistCollection().updateOne(
      { userEmail: req.user.email, studioId },
      { $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) {
      throw error;
    }
  }

  return res.status(201).json({
    success: true,
    message: "Studio saved to wishlist",
    saved: true,
  });
};

const removeWishlistStudio = async (req, res) => {
  const { studioId: studioIdInput } = req.params;
  if (!isValidObjectId(studioIdInput)) {
    return res.status(400).json({
      success: false,
      message: "Invalid studio ID",
    });
  }

  await getWishlistCollection().deleteOne({
    userEmail: req.user.email,
    studioId: new ObjectId(studioIdInput),
  });

  return res.json({
    success: true,
    message: "Studio removed from wishlist",
    saved: false,
  });
};

module.exports = {
  getWishlistIds,
  getWishlist,
  addWishlistStudio,
  removeWishlistStudio,
};
