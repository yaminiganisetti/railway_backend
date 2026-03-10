function getOTPMessage(otp) {
  return `Your Railway Exam Portal OTP is ${otp}. It expires in 5 minutes.`;
}

function getExamAlertMessage(notificationData) {
  const {
    examName = "New exam notification",
    applyEnd = "TBA",
    officialLink = "",
  } = notificationData;

  return `Exam alert: ${examName}. Apply before ${applyEnd}. ${officialLink}`.trim();
}

module.exports = {
  getOTPMessage,
  getExamAlertMessage,
};
