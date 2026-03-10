const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const { requireAuth } = require("../middleware/auth.middleware");
const { requireRole } = require("../middleware/role.middleware");
const { uploadSingleFile } = require("../middleware/uploadMiddleware");
const { uploadPDF } = require("../services/cloudinaryService");

const router = express.Router();

router.post(
  "/pdf",
  requireAuth,
  requireRole("admin"),
  uploadSingleFile,
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "File is required" });
    }

    const uploaded = await uploadPDF(req.file.path, "railway-portal/pdfs");

    return res.status(201).json({
      success: true,
      message: "PDF uploaded successfully",
      data: {
        url: uploaded.url,
        publicId: uploaded.publicId,
        resourceType: uploaded.resourceType,
        originalName: uploaded.originalName || req.file.originalname,
      },
    });
  })
);

module.exports = router;
