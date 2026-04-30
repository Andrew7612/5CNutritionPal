import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import pg from "pg";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error(
    "\n❌ DATABASE_URL is not set.\n\n" +
    "Get it from your Supabase dashboard:\n" +
    "  Project Settings → Database → Connection string → URI\n\n" +
    "Then add it to .env.local:\n" +
    '  DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-us-west-1.pooler.supabase.com:5432/postgres\n\n' +
    "Or run directly:\n" +
    '  DATABASE_URL="your-url" node scripts/setup-db.mjs\n'
  );
  process.exit(1);
}

const client = new pg.Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function run() {
  console.log("Connecting to database...");
  await client.connect();
  console.log("✓ Connected\n");

  const migration = readFileSync(join(root, "supabase/migrations/001_initial_schema.sql"), "utf8");
  console.log("Running migration...");
  await client.query(migration);
  console.log("✓ Migration complete\n");

  const seed = readFileSync(join(root, "supabase/seed.sql"), "utf8");
  console.log("Running seed...");
  await client.query(seed);
  console.log("✓ Seed complete\n");

  const { rows } = await client.query("SELECT name, college FROM dining_halls ORDER BY college");
  console.log("Dining halls seeded:");
  rows.forEach((r) => console.log(`  - ${r.name} (${r.college})`));

  const { rows: profiles } = await client.query("SELECT id, display_name FROM profiles");
  console.log(`\nProfiles: ${profiles.length}`);
  profiles.forEach((r) => console.log(`  - ${r.display_name} (${r.id})`));

  console.log("\n✅ Database setup complete! Run 'npm run dev' to start the app.");
  await client.end();
}

run().catch((err) => {
  console.error("❌ Setup failed:", err.message);
  client.end();
  process.exit(1);
});
