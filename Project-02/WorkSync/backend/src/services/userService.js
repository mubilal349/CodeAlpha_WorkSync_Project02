import { Readable } from "node:stream";

import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { cloudinary, cloudinaryConfigured } from "../config/cloudinary.js";

const AVATAR_FOLDER = "worksync/avatars";

const getActiveUser = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new ApiError(404, "User account not found.");
  }

  if (user.status !== "active") {
    throw new ApiError(403, "Your account is currently unavailable.");
  }

  return user;
};

const ensureCloudinaryConfigured = () => {
  if (!cloudinaryConfigured) {
    throw new ApiError(503, "Avatar uploads are currently unavailable.");
  }
};

const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: AVATAR_FOLDER,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(result);
      },
    );

    Readable.from(buffer).pipe(stream);
  });
};

const deleteCloudinaryImage = async (publicId) => {
  if (!publicId || !cloudinaryConfigured) return;

  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: "image",
      invalidate: true,
    });
  } catch (error) {
    console.error("Failed to delete Cloudinary avatar:", error.message);
  }
};

// Retrieve the authenticated user's profile.
const getProfile = async (userId) => {
  const user = await getActiveUser(userId);

  return user;
};

// Update the user's name and bio.
const updateProfile = async (userId, updates) => {
  const user = await getActiveUser(userId);

  if (updates.name !== undefined) {
    user.name = updates.name;
  }

  if (updates.bio !== undefined) {
    user.bio = updates.bio;
  }

  await user.save();

  return user;
};

// Upload or replace the user's avatar.
const uploadAvatar = async (userId, file) => {
  if (!file) {
    throw new ApiError(400, "Please select an avatar image.");
  }

  ensureCloudinaryConfigured();

  const user = await User.findById(userId).select("+avatarPublicId");

  if (!user) {
    throw new ApiError(404, "User account not found.");
  }

  if (user.status !== "active") {
    throw new ApiError(403, "Your account is currently unavailable.");
  }

  let uploadedImage;

  try {
    uploadedImage = await uploadToCloudinary(file.buffer);

    const previousPublicId = user.avatarPublicId;

    user.avatar = uploadedImage.secure_url;
    user.avatarPublicId = uploadedImage.public_id;

    await user.save();

    // Remove the old image only after the new image is saved.
    if (previousPublicId && previousPublicId !== uploadedImage.public_id) {
      await deleteCloudinaryImage(previousPublicId);
    }

    return user;
  } catch (error) {
    // Clean up the newly uploaded image if saving the profile fails.
    if (uploadedImage?.public_id) {
      await deleteCloudinaryImage(uploadedImage.public_id);
    }

    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(500, "Failed to upload your avatar.");
  }
};

// Remove the user's current avatar.
const removeAvatar = async (userId) => {
  const user = await User.findById(userId).select("+avatarPublicId");

  if (!user) {
    throw new ApiError(404, "User account not found.");
  }

  if (user.status !== "active") {
    throw new ApiError(403, "Your account is currently unavailable.");
  }

  const previousPublicId = user.avatarPublicId;

  user.avatar = null;
  user.avatarPublicId = null;

  await user.save();

  await deleteCloudinaryImage(previousPublicId);

  return user;
};

const userService = {
  getProfile,
  updateProfile,
  uploadAvatar,
  removeAvatar,
};

export default userService;
