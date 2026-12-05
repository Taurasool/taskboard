import "dotenv/config";
import { createApp } from "./app.js";
import { apiRouter } from "./api.js";

const PORT = process.env.PORT || 5000;
const app = createApp(apiRouter);

export default app;

if (process.env.VERCEL !== "1") {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}
