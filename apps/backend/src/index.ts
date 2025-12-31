import { Hono } from "hono";
import { auth } from "@/auth";
import { cors } from "hono/cors";
import type { Session, User } from "better-auth";
import workoutsApp from "@/workouts";
import intervalsApp from "@/intervals";
import statsApp from "@/stats";

const app = new Hono<{
  Bindings: CloudflareBindings;
  Variables: {
    user: User | null;
    session: Session | null;
  };
}>();

app.get("/", (c) => {
  return c.text("Hello From RunPal!");
});

app.use(
  "/*",
  cors({
    origin: "https://app.runpal.bttr.studio",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["POST", "GET", "OPTIONS", "DELETE", "PUT"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
    credentials: true,
  }),
);

app.get("/api/auth/me", async (c) => {
  const authInstance = auth(c.env);

  const headers = new Headers();
  for (const [key, value] of c.req.raw.headers) {
    headers.append(key, value);
  }

  const session = await authInstance.api.getSession({ headers });

  if (!session) return c.json({ error: "Not logged in" }, 401);

  return c.json({ user: session.user });
});

app.on(["GET", "POST"], "/api/*", (c) => {
  return auth(c.env).handler(c.req.raw);
});

app.route("/workouts", workoutsApp);
app.route("/workouts", intervalsApp);
app.route("/stats", statsApp);

export default app;
