// All settings come from environment variables (.env locally, Vercel settings when deployed).
// Secrets never live in the code.
const required = ["MONGODB_URI", "JWT_SECRET", "CLIENT_URL"];
for (const name of required) {
  if (!process.env[name]) throw new Error(`Missing environment variable: ${name}`);
}

export const env = {
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  clientUrl: process.env.CLIENT_URL,
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || "",
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  port: Number(process.env.PORT) || 5050,
  isProduction: process.env.NODE_ENV === "production",
};
