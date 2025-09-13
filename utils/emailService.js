const emailjs = require('@emailjs/nodejs');

const sendEmail = async (templateId, templateParams) => {
  try {
    const response = await emailjs.send(
      process.env.EMAILJS_SERVICE_ID,
      templateId,
      templateParams,
      {
        publicKey: process.env.EMAILJS_PUBLIC_KEY,
        // Private key is only needed for certain operations
        // If you're still getting errors, try without privateKey
      }
    );

    console.log("Email sent successfully:", response);
    return { success: true, response: response };
  } catch (error) {
    console.error("Failed to send email:", error);
    return { success: false, error };
  }
};

const EMAIL_TEMPLATES = {
  LEAVE_APPROVAL: "template_tf6dj7s",
  WELCOME_EMAIL: "template_vhq7oae",
  EVENT_NOTIFICATION: "template_e54mx2c",
  REGISTRATION_APPROVAL: "template_registration_approval",
  COURSE_ALLOCATION: "template_x1lfxeb",
};

module.exports = { sendEmail, EMAIL_TEMPLATES };