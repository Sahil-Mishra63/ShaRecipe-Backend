
import nodemailer from 'nodemailer';

// SMTP configuration is optional during deployment.
const smtpHost = process.env.SMTP_HOST?.trim();
const smtpPort = Number(process.env.SMTP_PORT || 587);
const smtpUser = process.env.SMTP_USER?.trim();
const smtpPass = process.env.SMTP_PASS;
const emailFrom = process.env.EMAIL_FROM?.trim();

// Create the transporter only when SMTP credentials are available.
const isSmtpConfigured = Boolean(
  smtpHost && smtpUser && smtpPass && emailFrom
);

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass
      }
    })
  : null;

  
if (!isSmtpConfigured) {
  console.log('SMTP is not configured. Email functionality is disabled.');
} else {
  console.log('SMTP configuration loaded successfully.');
}

// Call this function only when email functionality is required.
export const sendEmail = async ({ to, subject, html }) => {
  if (!transporter) {
    throw new Error(
      'Email functionality is currently unavailable. SMTP is not configured.'
    );
  }

  return transporter.sendMail({
    from: emailFrom,
    to,
    subject,
    html
  });
};

export default transporter;
