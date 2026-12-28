// `prisma migrate dev` may offer to reset the database it points to.
// Refuse to run it against anything that is not on this machine.
import "dotenv/config";

let host = "";
try {
  host = new URL(process.env.DATABASE_URL ?? "").hostname;
} catch {
  // reported below
}

if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) {
  console.error(
    `Stopped: DATABASE_URL points to "${host || "nothing"}", not a local database.\n` +
      "Use a local Postgres for development. For production, run `npm run prisma:migrate:deploy`."
  );
  process.exit(1);
}
