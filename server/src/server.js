import "./config/env.js";
import app from "./app.js";
import { validateJwtSecret } from "./utils/accessToken.js";

const port = Number(process.env.PORT) || 5000;

try {
  validateJwtSecret();
} catch (error) {
  console.error(`Configuration error: ${error.message}`);
  process.exit(1);
}

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});
