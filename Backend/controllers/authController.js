
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import Otp from "../models/Otp.js";
import sendEmail from "../utils/sendEmail.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const OTP_TTL_MIN = 10;
const OTP_RESEND_SECONDS = 60;
const OTP_MAX_ATTEMPTS = 5;

const ROLES = ["jobseeker", "employer"];

const makeToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

const safeUser = (user) => ({
  id: user._id,
  email: user.email,
  role: user.role,
});

const isValidEmail = (email) =>
  email.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

// Password validation
function passwordProblems(password) {
  const problems = [];

  if (password.length < 8)
    problems.push("is too short (minimum 8 characters)");

  if (password.length > 64)
    problems.push("is too long (maximum 64 characters)");

  if (!/[A-Z]/.test(password))
    problems.push("has no uppercase letter");

  if (!/[a-z]/.test(password))
    problems.push("has no lowercase letter");

  if (!/\d/.test(password))
    problems.push("has no number");

  if (!/[^A-Za-z0-9\s]/.test(password))
    problems.push("has no special character (like ! @ # $)");

  if (/\s/.test(password))
    problems.push("contains spaces");

  return problems;
}

const joinList = (items) =>
  items.length > 1
    ? `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`
    : items[0];

// Verify Google credential
async function verifyGoogleCredential(credential) {
  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();

  if (!payload?.email || !payload.email_verified) {
    throw new Error("Your Google email is not verified");
  }

  return payload;
}

// POST /api/auth/send-otp
export async function sendSignupOtp(req, res, next) {
  try {
    const email = String(req.body.email ?? "").trim().toLowerCase();

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address",
      });
    }

    if (await User.exists({ email })) {
      return res.status(409).json({
        message: "An account with this email already exists",
      });
    }

    const existing = await Otp.findOne({ email });

    if (existing) {
      const wait =
        OTP_RESEND_SECONDS -
        Math.floor((Date.now() - existing.lastSentAt.getTime()) / 1000);

      if (wait > 0) {
        return res.status(429).json({
          message: `Please wait ${wait} seconds before requesting a new code`,
        });
      }
    }

    const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
    const codeHash = await bcrypt.hash(code, 10);

    await Otp.findOneAndUpdate(
      { email },
      {
        codeHash,
        attempts: 0,
        expiresAt: new Date(Date.now() + OTP_TTL_MIN * 60 * 1000),
        lastSentAt: new Date(),
      },
      { upsert: true }
    );

    await sendEmail({
      to: email,
      subject: "Your verification code",
      text: `Your verification code is ${code}. It expires in ${OTP_TTL_MIN} minutes.`,
      html: `<p>Your verification code is:</p>
             <h2 style="letter-spacing:4px">${code}</h2>
             <p>It expires in ${OTP_TTL_MIN} minutes. If you did not request this, ignore this email.</p>`,
    });

    res.json({
      message: "Verification code sent to your email",
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/verify-otp
export async function verifySignupOtp(req, res, next) {
  try {
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const otp = String(req.body.otp ?? "").trim();

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address",
      });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        message: "Enter the 6-digit code sent to your email",
      });
    }

    const record = await Otp.findOne({ email });

    if (!record || record.expiresAt < new Date()) {
      return res.status(400).json({
        message: "Code expired. Please request a new one",
      });
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      await record.deleteOne();

      return res.status(429).json({
        message: "Too many wrong attempts. Please request a new code",
      });
    }

    if (!(await bcrypt.compare(otp, record.codeHash))) {
      record.attempts += 1;
      await record.save();

      return res.status(400).json({
        message: "Incorrect code",
      });
    }

    res.json({
      message: "Email verified",
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/signup
export async function signup(req, res, next) {
  try {
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password ?? "");
    const confirmPassword = String(req.body.confirmPassword ?? password);
    const role = String(req.body.role ?? "");

    if (!email || !password || !role) {
      return res.status(400).json({
        message: "Please fill in all fields",
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address",
      });
    }

    if (!ROLES.includes(role)) {
      return res.status(400).json({
        message: "Role must be jobseeker or employer",
      });
    }

    const problems = passwordProblems(password);

    if (problems.length) {
      return res.status(400).json({
        message: `Password not accepted: it ${joinList(problems)}.`,
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        message: "Passwords do not match",
      });
    }

    if (await User.exists({ email })) {
      return res.status(409).json({
        message: "An account with this email already exists",
      });
    }

    // OTP verification
    const otp = String(req.body.otp ?? "").trim();

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        message: "Enter the 6-digit code sent to your email",
      });
    }

    const record = await Otp.findOne({ email });

    if (!record || record.expiresAt < new Date()) {
      return res.status(400).json({
        message: "Code expired. Please request a new one",
      });
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      await record.deleteOne();

      return res.status(429).json({
        message: "Too many wrong attempts. Please request a new code",
      });
    }

    if (!(await bcrypt.compare(otp, record.codeHash))) {
      record.attempts += 1;
      await record.save();

      return res.status(400).json({
        message: "Incorrect code",
      });
    }

    // OTP can only be used once
    await Otp.deleteOne({ email });

    const user = await User.create({
      email,
      password,
      role,
    });

    res.status(201).json({
      message: "Account created successfully",
      token: makeToken(user),
      user: safeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login
// No role is required from frontend.
// User role is identified from the database.
export async function login(req, res, next) {
  try {
    const email = String(req.body.email ?? "").trim().toLowerCase();
    const password = String(req.body.password ?? "");

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        message: "Invalid email or password. Please check your details or sign up first.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: "Your account has been deactivated. Please contact admin.",
      });
    }

    if (!["jobseeker", "employer", "admin"].includes(user.role)) {
      return res.status(403).json({
        message: "Invalid account role. Please contact admin.",
      });
    }

    res.status(200).json({
      message: "Login successful",
      token: makeToken(user),
      user: safeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

// Support existing route imports
export { login as loginUser };

// POST /api/auth/google
// First request: { credential }
// Second request for a new user: { credential, role }
export async function googleAuth(req, res, next) {
  try {
    const credential = String(req.body.credential ?? "");
    const role = String(req.body.role ?? "");

    if (!credential) {
      return res.status(400).json({
        message: "Google sign-in failed",
      });
    }

    let payload;

    try {
      payload = await verifyGoogleCredential(credential);
    } catch (err) {
      return res.status(401).json({
        message: err.message || "Google sign-in failed",
      });
    }

    const email = payload.email.trim().toLowerCase();

    let user = await User.findOne({ email });

    // Existing user: login using the role already saved in database
    if (user) {
      if (!["jobseeker", "employer", "admin"].includes(user.role)) {
        return res.status(403).json({
          message: "Invalid account role. Please contact admin.",
        });
      }

      // Prevent linking a different Google account
      if (user.googleId && user.googleId !== payload.sub) {
        return res.status(403).json({
          message: "This account is already linked to another Google account.",
        });
      }

      // Link Google to an existing account with the same verified email
      if (!user.googleId) {
        await User.updateOne(
          { _id: user._id },
          { googleId: payload.sub }
        );

        user.googleId = payload.sub;
      }

      if (!user.isActive) {
        return res.status(403).json({
          message: "Your account has been deactivated. Please contact admin.",
        });
      }

      return res.status(200).json({
        message: "Login successful",
        token: makeToken(user),
        user: safeUser(user),
      });
    }

    // New Google user: do not create account until role is selected
    if (!role) {
      return res.status(200).json({
        requiresRoleSelection: true,
        message: "Please select your account type to continue.",
      });
    }

    // Public Google registration only supports these two roles
    if (!ROLES.includes(role)) {
      return res.status(400).json({
        message: "Please select Job Seeker or Employer.",
      });
    }

    // Create account only after role selection
    user = await User.create({
      email,
      name: payload.name ?? "",
      googleId: payload.sub,
      role,
    });

    res.status(201).json({
      message: "Google account created successfully",
      token: makeToken(user),
      user: safeUser(user),
    });
  } catch (err) {
    next(err);
  }
}
