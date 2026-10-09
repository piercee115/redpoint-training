import { auth } from "../lib/auth";

async function seed() {
  console.log("Seeding default Redpoint staff users...");

  const defaultUsers = [
    {
      email: "staff@redpointclimbing.com",
      password: "CHANGE_ME",
      name: "Front Desk Staff",
    },
    {
      email: "manager@redpointclimbing.com",
      password: "CHANGE_ME",
      name: "Operations Manager",
    },
    {
      email: "admin@redpointclimbing.com",
      password: "CHANGE_ME",
      name: "Pierce",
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
      console.log(`Created user: ${user.email} (password: ${user.password})`);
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

seed().catch(console.error);
