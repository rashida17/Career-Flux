// how a user is stored in MongoDB (collection: users)
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      default: "",
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

        password: {
      type: String,
      required: function () { return !this.googleId; }, // Google users have no password
      select: false,
    },

    googleId: { type: String, unique: true, sparse: true },

   role: {
  type: String,
  enum: ["jobseeker", "employer", "admin"],
  required: true,
    immutable: true, 
},

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Password hashing
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Password comparison
userSchema.methods.comparePassword = function (plain) {
  if (!this.password) return Promise.resolve(false); // Google-only account
  return bcrypt.compare(plain, this.password);
};

export default mongoose.model("User", userSchema);