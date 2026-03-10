const { sendPaymentSuccessEmail } = require("./emailService");
const { sendSMS } = require("./smsservice");

function formatDate(value) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
}

function buildPaymentSummary(paymentData = {}) {
  return {
    plan: paymentData.plan || "Unknown",
    startDate: formatDate(paymentData.startDate),
    endDate: formatDate(paymentData.endDate),
    paymentId: paymentData.paymentId || paymentData.id || "-",
    amount: paymentData.amount || null,
    currency: paymentData.currency || "INR",
  };
}

async function handleSuccessfulPaymentNotification(user = {}, subscription = {}) {
  const summary = buildPaymentSummary(subscription);

  let emailSent = false;
  let smsSent = false;
  let emailResult = null;
  let smsResult = null;

  if (user.email) {
    emailResult = await sendPaymentSuccessEmail(user.email, summary);
    emailSent = Boolean(emailResult && emailResult.success);
  }

  if (user.phone) {
    const message =
      `Payment success. Plan: ${summary.plan}, ` +
      `Start: ${summary.startDate}, End: ${summary.endDate}, ` +
      `Payment ID: ${summary.paymentId}`;

    smsResult = await sendSMS({ to: user.phone, message });
    smsSent = Boolean(smsResult && smsResult.success);
  }

  return {
    success: emailSent || smsSent,
    data: {
      emailSent,
      smsSent,
      emailResult,
      smsResult,
      paymentSummary: summary,
    },
  };
}

module.exports = {
  handleSuccessfulPaymentNotification,
  buildPaymentSummary,
};
