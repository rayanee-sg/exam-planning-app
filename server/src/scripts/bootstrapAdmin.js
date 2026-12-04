import "../config/env.js";
import { databasePool } from "../config/database.js";
import { bootstrapAdministrator } from "../services/adminBootstrap.js";

try {
  const result = await bootstrapAdministrator({
    credentials: {
      email: process.env.BOOTSTRAP_ADMIN_EMAIL,
      firstName: process.env.BOOTSTRAP_ADMIN_FIRST_NAME,
      lastName: process.env.BOOTSTRAP_ADMIN_LAST_NAME,
      password: process.env.BOOTSTRAP_ADMIN_PASSWORD,
    },
  });

  if (result.created) {
    console.info(`Initial system administrator created (user id ${result.userId}).`);
  } else {
    console.info("The configured system administrator is already provisioned; no changes made.");
  }
} catch (error) {
  console.error(`Administrator bootstrap failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await databasePool.end();
}
