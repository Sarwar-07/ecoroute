import env from "./config/env.js";
import connectDB from "./config/db.js";
import app from "./app.js";

const startServer = async () => {
  try {
    await connectDB();

    if (!process.env.VERCEL) {
      app.listen(env.PORT, () => {
        console.log(`EcoRoute server listening on port ${env.PORT}`);
      });
    }
  } catch (error) {
    console.error("Failed to start EcoRoute server:", error);
    process.exit(1);
  }
};

if (!process.env.VERCEL) {
  startServer();
}

export default app;
