function getOTPTemplate(otp) {
  return {
    subject: "Your OTP for Railway Exam Portal",
    text: `Your OTP is ${otp}. It will expire in 5 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.5;">
        <h2>Railway Exam Portal OTP</h2>
        <p>Your verification code is:</p>
        <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">${otp}</p>
        <p>This OTP will expire in 5 minutes.</p>
      </div>
    `,
  };
}

function getExamAlertTemplate(notificationData) {
  const {
    examName = "New exam notification",
    applyStart = "TBA",
    applyEnd = "TBA",
    vacancyCount = "N/A",
    officialLink = "#",
  } = notificationData;

  return {
    subject: "New Exam Notification Available",
    text:
      `Exam: ${examName}\n` +
      `Vacancies: ${vacancyCount}\n` +
      `Apply Start: ${applyStart}\n` +
      `Apply End: ${applyEnd}\n` +
      `Official Link: ${officialLink}`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.5;">
        <h2>New Exam Notification Available</h2>
        <p><strong>Exam:</strong> ${examName}</p>
        <p><strong>Vacancies:</strong> ${vacancyCount}</p>
        <p><strong>Apply Start:</strong> ${applyStart}</p>
        <p><strong>Apply End:</strong> ${applyEnd}</p>
        <p><a href="${officialLink}" target="_blank" rel="noreferrer">View official notification</a></p>
      </div>
    `,
  };
}

function getPaymentSuccessTemplate(paymentData) {
  const {
    plan = "Plan",
    startDate = "-",
    endDate = "-",
    paymentId = "-",
  } = paymentData;

  return {
    subject: "Subscription Activated Successfully",
    text:
      `Plan: ${plan}\n` +
      `Start Date: ${startDate}\n` +
      `End Date: ${endDate}\n` +
      `Payment ID: ${paymentId}`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.5;">
        <h2>Subscription Activated Successfully</h2>
        <p><strong>Plan:</strong> ${plan}</p>
        <p><strong>Start Date:</strong> ${startDate}</p>
        <p><strong>End Date:</strong> ${endDate}</p>
        <p><strong>Payment ID:</strong> ${paymentId}</p>
      </div>
    `,
  };
}

module.exports = {
  getOTPTemplate,
  getExamAlertTemplate,
  getPaymentSuccessTemplate,
};
