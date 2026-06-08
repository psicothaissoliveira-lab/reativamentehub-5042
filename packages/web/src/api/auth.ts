import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { db } from "./database";

export const auth = betterAuth({
  basePath: "/api/auth",
  baseURL: process.env.WEBSITE_URL ?? "http://localhost:4200",
  database: drizzleAdapter(db, { provider: "sqlite" }),
  emailAndPassword: { enabled: true },
  secret: process.env.BETTER_AUTH_SECRET ?? "reativamenteHub-secret-2024-change-in-production",
  trustedOrigins: ["*"],
  plugins: [bearer()],
  user: {
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "professional",
        input: true,
      },
    },
  },
});
