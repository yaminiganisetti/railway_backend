const nodemailer = require("nodemailer");
const {
  getOTPTemplate,
  getExamAlertTemplate,
  getPaymentSuccessTemplate,
} = require("../utils/emailTemplates");

let transporter;

function getTransporter() {
  if (transporter) {
    return transporter;
  }

  const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS } = process.env;
  if (!EMAIL_HOST || !EMAIL_PORT || !EMAIL_USER || !EMAIL_PASS) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: EMAIL_HOST,
    port: Number(EMAIL_PORT),
    secure: Number(EMAIL_PORT) === 465,
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
  });

  return transporter;
}

async function sendEmail({ to, subject, html, text }) {
  const mailer = getTransporter();

  if (!mailer) {
    console.warn("Email service is not configured");
    return { success: false, skipped: true, provider: "nodemailer" };
  }

  try {
    await mailer.sendMail({
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to,
      subject,
      html,
      text,
    });

    return { success: true, provider: "nodemailer" };
  } catch (error) {
    console.error("Email send failed");
    console.error(error.message);
    return { success: false, error: error.message, provider: "nodemailer" };
  }
}

function sendOTPEmail(to, otp) {
  const template = getOTPTemplate(otp);
  return sendEmail({ to, ...template });
}

function sendExamAlertEmail(to, notificationData) {
  const template = getExamAlertTemplate(notificationData);
  return sendEmail({ to, ...template });
}

function sendPaymentSuccessEmail(to, paymentData) {
  const template = getPaymentSuccessTemplate(paymentData);
  return sendEmail({ to, ...template });
}

module.exports = {
  sendEmail,
  sendOTPEmail,
  sendExamAlertEmail,
  sendPaymentSuccessEmail,
};
