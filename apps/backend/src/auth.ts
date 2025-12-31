import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import * as schema from "@/db/schema/auth";
import {
  openAPI,
  bearer,
  lastLoginMethod,
  magicLink,
} from "better-auth/plugins";
import { Resend } from "resend";
import { MagicLinkTemplate } from "@/emails/magic-link-template";
import * as React from "react";
import { createClient } from "@/db/client";

export const auth = (
  env: CloudflareBindings,
): ReturnType<typeof betterAuth> => {
  const db = createClient(env.DATABASE_URL);
  const resend = new Resend(env.RESEND_TOKEN);

  return betterAuth({
    advanced: {
      ipAddress: {
        ipAddressHeaders: ["x-client-ip", "x-forwarded-for"],
        disableIpTracking: false,
      },
      useSecureCookies: true,
      disableCSRFCheck: false,
      crossSubDomainCookies: {
        enabled: true,
        domain: "runpal.bttr.studio",
      },
      cookies: {
        session_token: {
          attributes: {
            httpOnly: true,
            secure: true,
          },
        },
      },
    },
    database: drizzleAdapter(db, { provider: "pg", schema }),
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.PRODUCTION_URL, env.DEVELOPMENT_URL],
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID as string,
        clientSecret: env.GOOGLE_CLIENT_SECRET as string,
        accessType: "offline",
        prompt: "select_account consent",
      },
    },
    plugins: [
      lastLoginMethod(),
      openAPI(),
      bearer(),
      magicLink({
        sendMagicLink: async ({ email, token, url }, request) => {
          const { data, error } = await resend.emails.send({
            from: "RunTrack <onboarding@emails.jannisarndt.com>",
            to: email,
            subject: "Your RunTrack Magic Login Link",
            react: React.createElement(MagicLinkTemplate, {
              email: email,
              link: url,
            }),
          });
        },
      }),
    ],
  });
};
