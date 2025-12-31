import { Hono } from "hono";
import type { Session, User } from "better-auth";
import { and, eq, sql } from "drizzle-orm";
import { workoutsTable } from "./db/schema/workouts";
import { slugify } from "@/lib/utils"; // helper to create slugs
import { getUserAndDb } from "@/lib/utils"; // reuse your existing helper

const workoutsApp = new Hono<{
  Bindings: CloudflareBindings;
  Variables: {
    user: User | null;
    session: Session | null;
  };
}>();

async function generateUniqueSlug(db: any, userId: string, name: string) {
  const baseSlug = slugify(name);

  // Get all existing slugs starting with baseSlug for this user
  const existing = await db
    .select({ slug: workoutsTable.slug })
    .from(workoutsTable)
    .where(
      and(
        eq(workoutsTable.user_id, userId),
        sql`(${workoutsTable.slug} LIKE ${baseSlug} || '%')`,
      ),
    );

  if (!existing.length) return baseSlug;

  // Find highest suffix number
  const numbers = existing.map((w: any) => {
    const match = w.slug.match(/-(\d+)$/);
    return match ? parseInt(match[1], 10) : 0;
  });

  const nextNumber = Math.max(...numbers) + 1;
  return `${baseSlug}-${nextNumber}`;
}

// Get all workouts
workoutsApp.get("/", async (c) => {
  const context = await getUserAndDb(c);
  if (!context) return c.json({ error: "Not logged in" }, 401);

  const { session, db } = context;
  const workouts = await db
    .select()
    .from(workoutsTable)
    .where(eq(workoutsTable.user_id, session.user.id));

  const workoutsData = workouts.map(({ id, user_id, ...rest }) => rest);
  return c.json({ workouts: workoutsData });
});

// Edit a workout by slug
workoutsApp.put("/:slug", async (c) => {
  const context = await getUserAndDb(c);
  if (!context) return c.json({ error: "Not logged in" }, 401);

  const { session, db } = context;
  const slug = c.req.param("slug");
  const body = await c.req.json();
  const { name, description } = body;

  const workout = await db
    .select()
    .from(workoutsTable)
    .where(
      and(
        eq(workoutsTable.user_id, session.user.id),
        eq(workoutsTable.slug, slug),
      ),
    );

  if (!workout[0]) return c.json({ error: "Workout not found" }, 404);

  // Update slug if name changed
  const newSlug =
    workout[0].name !== name
      ? await generateUniqueSlug(db, session.user.id, name)
      : slug;

  const updated = await db
    .update(workoutsTable)
    .set({ name, description, slug: newSlug })
    .where(
      and(
        eq(workoutsTable.user_id, session.user.id),
        eq(workoutsTable.slug, slug),
      ),
    )
    .returning();

  const { id, user_id, ...updatedData } = updated[0];
  return c.json({ workout: updatedData });
});

// Get a specific workout by slug
workoutsApp.get("/:slug", async (c) => {
  const context = await getUserAndDb(c);
  if (!context) return c.json({ error: "Not logged in" }, 401);

  const { session, db } = context;
  const slug = c.req.param("slug");

  const workout = await db
    .select()
    .from(workoutsTable)
    .where(
      and(
        eq(workoutsTable.user_id, session.user.id),
        eq(workoutsTable.slug, slug),
      ),
    );

  if (!workout[0]) return c.json({ error: "Workout not found" }, 404);
  const { id, user_id, ...workoutData } = workout[0];
  return c.json({ workout: workoutData });
});

// Insert a new workout
workoutsApp.post("/", async (c) => {
  const context = await getUserAndDb(c);
  if (!context) return c.json({ error: "Not logged in" }, 401);

  const { session, db } = context;
  const body = await c.req.json();
  const { name, description } = body;

  // Get next workout_number per user
  const maxWorkout = await db
    .select({ max: sql<number>`MAX(${workoutsTable.workout_number})` })
    .from(workoutsTable)
    .where(eq(workoutsTable.user_id, session.user.id));

  const nextNumber = (maxWorkout[0]?.max ?? 0) + 1;

  const slug = await generateUniqueSlug(db, session.user.id, name);

  const workout = await db
    .insert(workoutsTable)
    .values({
      user_id: session.user.id,
      workout_number: nextNumber,
      name,
      description,
      slug,
    })
    .returning();

  const workoutInserted = workout[0];
  const { id, user_id, ...workoutData } = workoutInserted;
  return c.json({ workout: workoutData });
});

// Delete a workout by slug
workoutsApp.delete("/:slug", async (c) => {
  const context = await getUserAndDb(c);
  if (!context) return c.json({ error: "Not logged in" }, 401);

  const { session, db } = context;
  const slug = c.req.param("slug");

  await db
    .delete(workoutsTable)
    .where(
      and(
        eq(workoutsTable.user_id, session.user.id),
        eq(workoutsTable.slug, slug),
      ),
    );

  return c.json({ success: true });
});

// Copy a workout by slug
workoutsApp.post("/:slug/copy", async (c) => {
  const context = await getUserAndDb(c);
  if (!context) return c.json({ error: "Not logged in" }, 401);

  const { session, db } = context;
  const slug = c.req.param("slug");

  const original = await db
    .select()
    .from(workoutsTable)
    .where(
      and(
        eq(workoutsTable.user_id, session.user.id),
        eq(workoutsTable.slug, slug),
      ),
    );

  if (!original[0]) return c.json({ error: "Workout not found" }, 404);

  const originalWorkout = original[0];

  const newSlug = await generateUniqueSlug(
    db,
    session.user.id,
    originalWorkout.name + "-copy",
  );

  // Get next workout_number per user
  const maxWorkout = await db
    .select({ max: sql<number>`MAX(${workoutsTable.workout_number})` })
    .from(workoutsTable)
    .where(eq(workoutsTable.user_id, session.user.id));

  const nextNumber = (maxWorkout[0]?.max ?? 0) + 1;

  const copy = await db
    .insert(workoutsTable)
    .values({
      user_id: session.user.id,
      workout_number: nextNumber,
      name: originalWorkout.name + " Copy",
      description: originalWorkout.description,
      slug: newSlug,
    })
    .returning();

  const copyInserted = copy[0];
  const { id, user_id, ...copyData } = copyInserted;
  return c.json({ workout: copyData });
});

export default workoutsApp;
