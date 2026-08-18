const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

async function sendEmail(to, subject, text) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('[EMAIL] ⚠️ EMAIL_USER or EMAIL_PASS not set in .env. Skipping email send.');
    console.log(`[EMAIL] 📧 To: ${to}\n[EMAIL] 📄 Subject: ${subject}\n[EMAIL] 📝 Message: ${text}`);
    return;
  }

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to,
    subject,
    text,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('[EMAIL] ✅ Email sent: ' + info.response);
    return info;
  } catch (error) {
    console.error('[EMAIL] ❌ Error sending email:', error);
    throw error;
  }
}

module.exports = { sendEmail };
