import app from "./app.js";
import { env } from "./config/env.js";

// Locally we start the server ourselves.
// On Vercel the platform imports `app` and runs it, so listen() is skipped there.
if (!process.env.VERCEL) {
  app.listen(env.port, (error) => {
    // Express 5 passes errors here, e.g. the port is already used by another program
    if (error) {
      console.error(`Could not start on port ${env.port}: ${error.message}`);
      process.exit(1);
    }
    console.log(`TurfBook API on http://localhost:${env.port}`);
  });
}

export default app;
