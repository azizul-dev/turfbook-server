import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Hashed with bcrypt, never the real password. Empty for Google accounts.
    // select: false = not returned by queries unless we ask for it.
    password: { type: String, select: false },
    photo: { type: String, default: "" },
    role: { type: String, enum: ["customer", "owner", "admin"], default: "customer" },
    status: { type: String, enum: ["active", "blocked"], default: "active" },
    provider: { type: String, enum: ["email", "google"], default: "email" },
  },
  { timestamps: true }, // adds createdAt and updatedAt
);

// Never send the password hash to the browser, even by mistake
userSchema.set("toJSON", {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model("User", userSchema);
