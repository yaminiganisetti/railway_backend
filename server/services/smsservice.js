const axios = require("axios");
const { getOTPMessage, getExamAlertMessage } = require("../utils/smsTemplates");

async function sendViaFast2SMS(to, message) {
  if (!process.env.FAST2SMS_API_KEY) {
    return { success: false, skipped: true, provider: "fast2sms" };
  }

  try {
    await axios.post(
      "https://www.fast2sms.com/dev/bulkV2",
      {
        route: "q",
        message,
        language: "english",
        numbers: Array.isArray(to) ? to.join(",") : to,
      },
      {
        headers: {
          authorization: process.env.FAST2SMS_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    return { success: true, provider: "fast2sms" };
  } catch (error) {
    return { success: false, error: error.message, provider: "fast2sms" };
  }
}

async function sendViaMsg91(to, message) {
  if (!process.env.MSG91_AUTH_KEY || !process.env.MSG91_SENDER_ID) {
    return { success: false, skipped: true, provider: "msg91" };
  }

  try {
    await axios.post(
      "https://control.msg91.com/api/v5/flow/",
      {
        sender: process.env.MSG91_SENDER_ID,
        mobiles: Array.isArray(to) ? to.join(",") : to,
        message,
      },
      {
        headers: {
          authkey: process.env.MSG91_AUTH_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    return { success: true, provider: "msg91" };
  } catch (error) {
    return { success: false, error: error.message, provider: "msg91" };
  }
}

async function sendSMS({ to, message }) {
  if (!to || !message) {
    return { success: false, error: "SMS recipient and message are required" };
  }

  const fast2smsResult = await sendViaFast2SMS(to, message);
  if (fast2smsResult.success || fast2smsResult.skipped === false) {
    if (!fast2smsResult.success) {
      console.error("Fast2SMS send failed");
      console.error(fast2smsResult.error);
    }
    return fast2smsResult;
  }

  const msg91Result = await sendViaMsg91(to, message);
  if (!msg91Result.success && !msg91Result.skipped) {
    console.error("MSG91 send failed");
    console.error(msg91Result.error);
  }

  return msg91Result;
}

function sendOTPSMS(phone, otp) {
  return sendSMS({ to: phone, message: getOTPMessage(otp) });
}

function sendExamAlertSMS(phone, notificationData) {
  return sendSMS({ to: phone, message: getExamAlertMessage(notificationData) });
}

module.exports = {
  sendSMS,
  sendOTPSMS,
  sendExamAlertSMS,
};
