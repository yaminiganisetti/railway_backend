const { v2: cloudinary } = require("cloudinary");
const { removeLocalFile } = require("../utils/uploadHelpers");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

function ensureCloudinaryConfigured() {
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    const error = new Error("Cloudinary is not configured");
    error.statusCode = 500;
    throw error;
  }
}

function buildUploadResponse(result) {
  return {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType: result.resource_type,
    originalName: result.original_filename,
  };
}

async function uploadFile(filePath, folder = "railway-portal/uploads") {
  ensureCloudinaryConfigured();

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      resource_type: "auto",
    });
    return buildUploadResponse(result);
  } finally {
    await removeLocalFile(filePath);
  }
}

async function uploadPDF(filePath, folder = "railway-portal/pdfs") {
  ensureCloudinaryConfigured();

  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder,
      resource_type: "raw",
      format: "pdf",
    });
    return buildUploadResponse(result);
  } finally {
    await removeLocalFile(filePath);
  }
}

async function deleteFile(publicId, resourceType = "image") {
  ensureCloudinaryConfigured();
  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}

module.exports = {
  uploadFile,
  uploadPDF,
  deleteFile,
  buildUploadResponse,
};
