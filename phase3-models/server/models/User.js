const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const USER_CATEGORIES = ["SC", "ST", "OBC", "UR", "EWS"];
const SUBSCRIPTION_PLANS = ["Free", "Monthly", "Quarterly", "Annual"];
const USER_ROLES = ["Student", "Admin", "Content Creator", "Moderator"];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
    },
    phone: {
      type: String,
      required: [true, "Phone is required"],
      trim: true,
      match: [/^[0-9]{10}$/, "Phone must be 10 digits"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false,
    },
    category: {
      type: String,
      enum: USER_CATEGORIES,
      required: [true, "Category is required"],
    },
    targetExam: {
      type: String,
      required: [true, "Target exam is required"],
      trim: true,
    },
    subscriptionPlan: {
      type: String,
      enum: SUBSCRIPTION_PLANS,
      default: "Free",
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: "Student",
    },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

userSchema.set("toObject", {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
