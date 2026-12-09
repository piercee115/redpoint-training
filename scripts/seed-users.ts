import { auth } from "../lib/auth";

async function seed() {
  const defaultPassword = process.env.SEED_DEFAULT_PASSWORD;
  if (!defaultPassword) {
    throw new Error("SEED_DEFAULT_PASSWORD environment variable is required.");
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@redpointclimbing.com";
  console.log("Seeding default Redpoint staff users...");

  const defaultUsers = [
    {
      email: "staff@redpointclimbing.com",
      password: defaultPassword,
      name: "Front Desk Staff",
    },
    {
      email: "manager@redpointclimbing.com",
      password: defaultPassword,
      name: "Operations Manager",
    },
    {
      email: adminEmail,
      password: defaultPassword,
      name: "Administrator",
    },
  ];

  for (const user of defaultUsers) {
    try {
      await auth.api.signUpEmail({
        body: {
          email: user.email,
          password: user.password,
          name: user.name,
        },
      });
      console.log(`Created user: ${user.email}`);
    } catch (err: unknown) {
      const errorMsg = (err as Error)?.message || "";
      if (errorMsg.includes("already exists")) {
        console.log(`User already exists: ${user.email}`);
      } else {
        console.log(`User ${user.email}:`, errorMsg || err);
      }
    }
  }

  console.log("Default users seeded successfully.");
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
