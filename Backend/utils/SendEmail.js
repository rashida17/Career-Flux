import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  requireTLS: true,
  family: 4,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 30000,
});

export default function sendEmail({ to, subject, text, html, replyTo }) {
  const sender = process.env.EMAIL_USER;

  return transporter.sendMail({
    envelope: {
      from: sender,
      to: String(to).split(",").map((address) => address.trim()).filter(Boolean),
    },
    from: `"CareerFlux" <${sender}>`,
    to,
    replyTo: replyTo || sender,
    subject,
    text,
    html,
    headers: {
      "X-Auto-Response-Suppress": "All",
    },
  });
}