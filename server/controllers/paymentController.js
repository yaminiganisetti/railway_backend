const User = require("../models/User");
const { handleSuccessfulPaymentNotification } = require("../services/paymentService");

async function notifyPaymentSuccess(req, res) {
  const user = await User.findById(req.user.sub).select("_id name email phone role");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const subscription = {
    plan: req.body.plan,
    startDate: req.body.startDate,
    endDate: req.body.endDate,
    paymentId: req.body.paymentId,
    amount: req.body.amount,
    currency: req.body.currency,
  };

  const result = await handleSuccessfulPaymentNotification(user, subscription);

  return res.json({
    success: true,
    message: "Payment success communication sent",
    data: {
      emailSent: result.data.emailSent,
      smsSent: result.data.smsSent,
      paymentSummary: result.data.paymentSummary,
    },
  });
}

module.exports = {
  notifyPaymentSuccess,
};
