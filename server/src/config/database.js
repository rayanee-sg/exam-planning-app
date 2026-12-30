import mysql from "mysql2/promise";

export const databasePool = mysql.createPool({
  host: process.env.MYSQL_HOST || "localhost",
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE || "my_app",
  waitForConnections: true,
  connectionLimit: 10,
  // Connexion chiffrée pour les bases hébergées (TiDB Cloud, etc.)
  ssl:
    process.env.MYSQL_SSL === "true"
      ? { minVersion: "TLSv1.2", rejectUnauthorized: true }
      : undefined,
});