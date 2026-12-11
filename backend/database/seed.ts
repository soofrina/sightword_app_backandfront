import { Client } from "pg";
import { log } from "./logger";

// Makes the user named by FIRST_ADMIN_EMAIL an admin, but only while the
// database has no active admin. A new database has no users, and the app
// only lets in emails that are already users, so without this nobody can
// log in to add anyone else. Once an admin exists, this does nothing.
export const seedFirstAdmin = async (client: Client) => {
  const email = process.env.FIRST_ADMIN_EMAIL?.trim();
  if (!email) {
    log("FIRST_ADMIN_EMAIL not set, skipping first admin");
    return;
  }

  const { rows } = await client.query(
    "SELECT 1 FROM admin_users WHERE deleted_at IS NULL LIMIT 1",
  );
  if (rows.length > 0) {
    log("An admin already exists, skipping first admin");
    return;
  }

  await client.query("BEGIN");
  try {
    const user = await client.query<{ id: string }>(
      `INSERT INTO users (email) VALUES ($1)
       ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
       RETURNING id`,
      [email],
    );
    const admin = await client.query<{ id: string }>(
      "INSERT INTO admins DEFAULT VALUES RETURNING id",
    );
    await client.query(
      "INSERT INTO admin_users (user_id, admin_id) VALUES ($1, $2)",
      [user.rows[0].id, admin.rows[0].id],
    );
    await client.query("COMMIT");
    log("First admin added");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  }
};
