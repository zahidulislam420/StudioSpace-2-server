const { MongoClient } = require("mongodb");

let client;
let database;
let connectionPromise;

const connectDB = async () => {
  if (database) {
    return database;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is not configured");
  }

  client = new MongoClient(uri);
  connectionPromise = client
    .connect()
    .then(async () => {
      const connectedDatabase = client.db();
      const studios = connectedDatabase.collection("studios");
      const bookings = connectedDatabase.collection("bookings");
      const wishlist = connectedDatabase.collection("wishlist");

      await Promise.all([
        studios.createIndex({ category: 1 }),
        studios.createIndex({ ownerEmail: 1 }),
        studios.createIndex({ createdAt: 1 }),
        studios.createIndex({ rating: 1 }),
        bookings.createIndex({ studioId: 1, date: 1, status: 1 }),
        bookings.createIndex({ userEmail: 1 }),
        bookings.createIndex({ studioOwnerEmail: 1 }),
        wishlist.createIndex(
          { userEmail: 1, studioId: 1 },
          { unique: true }
        ),
        wishlist.createIndex({ userEmail: 1 }),
      ]);

      database = connectedDatabase;
      return database;
    })
    .catch(async (error) => {
      await client.close();
      client = undefined;
      database = undefined;
      connectionPromise = undefined;
      throw error;
    });

  return connectionPromise;
};

const getCollection = (name) => {
  if (!database) {
    throw new Error("MongoDB is not connected");
  }

  return database.collection(name);
};

const getStudiosCollection = () => getCollection("studios");
const getBookingsCollection = () => getCollection("bookings");
const getWishlistCollection = () => getCollection("wishlist");

const closeDB = async () => {
  if (client) {
    await client.close();
  }

  client = undefined;
  database = undefined;
  connectionPromise = undefined;
};

module.exports = {
  connectDB,
  getStudiosCollection,
  getBookingsCollection,
  getWishlistCollection,
  closeDB,
};
