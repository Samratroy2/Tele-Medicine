
const mongoose = require("mongoose");
const { Readable } = require("stream");

const BUCKET_NAME = "profileImages";

const getProfileImageBucket = () => {
  if (!mongoose.connection.db) {
    throw new Error("MongoDB is not connected.");
  }

  return new mongoose.mongo.GridFSBucket(
    mongoose.connection.db,
    { bucketName: BUCKET_NAME }
  );
};

const isValidProfileImageId = (id) =>
  typeof id === "string" &&
  mongoose.Types.ObjectId.isValid(id) &&
  id.length === 24;

const saveProfileImage = (file, userId) =>
  new Promise((resolve, reject) => {
    const fileId = new mongoose.Types.ObjectId();

    const uploadStream = getProfileImageBucket().openUploadStream(
      `${fileId.toString()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
      {
        id: fileId,
        contentType: file.mimetype,
        metadata: {
          userId: String(userId),
          uploadedAt: new Date(),
        },
      }
    );

    uploadStream.on("error", reject);
    uploadStream.on("finish", () => resolve(fileId.toString()));

    Readable.from(file.buffer).pipe(uploadStream);
  });

const deleteProfileImage = async (id) => {
  if (!isValidProfileImageId(id)) return;

  await getProfileImageBucket().delete(
    new mongoose.Types.ObjectId(id)
  );
};

module.exports = {
  getProfileImageBucket,
  isValidProfileImageId,
  saveProfileImage,
  deleteProfileImage,
};
