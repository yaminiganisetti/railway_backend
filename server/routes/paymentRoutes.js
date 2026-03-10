const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const { requireAuth } = require("../middleware/auth.middleware");
const { notifyPaymentSuccess } = require("../controllers/paymentController");

const router = express.Router();

router.post("/notify-success", requireAuth, asyncHandler(notifyPaymentSuccess));

module.exports = router;
