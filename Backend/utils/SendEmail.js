import nodemailer from "nodemailer";

// Create the transporter once instead of on every email
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  requireTLS: true,
  family: 4,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  connectionTimeout: 15000,
});

export default function sendEmail({ to, subject, text, html, replyTo }) {
  return transporter.sendMail({
    from: `"CareerFlux" <${process.env.EMAIL_USER}>`, // same name as in the email body
    to,
    replyTo: replyTo || process.env.EMAIL_USER,
    subject,
    text, // always send BOTH text and html
    html,
  });
}