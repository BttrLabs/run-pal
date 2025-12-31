import { Hono } from "hono";
import { and, eq, sql } from "drizzle-orm";
import { workoutsTable } from "./db/schema/workouts";
import { intervalsTable } from "./db/schema/intervals";
import { getUserAndDb } from "@/lib/utils";

const intervalsApp = new Hono<{ Bindings: CloudflareBindings }>();

// Get all intervals for a workout
intervalsApp.get("/:slug/intervals", async (c) => {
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

  const intervals = await db
    .select()
    .from(intervalsTable)
    .where(eq(intervalsTable.workout_id, workout[0].id));

  // map to remove id and workout_id
  const sanitized = intervals.map(
    ({ interval_number, distance_m, time_s, note, createdAt, updatedAt }) => ({
      interval_number,
      distance_m,
      time_s,
      note,
      createdAt,
      updatedAt,
    }),
  );

  return c.json({ intervals: sanitized });
});

// Create an interval for a workout
intervalsApp.post("/:slug/intervals", async (c) => {
  const context = await getUserAndDb(c);
  if (!context) return c.json({ error: "Not logged in" }, 401);
  const { session, db } = context;
  const slug = c.req.param("slug");
  const { distance_m, time_s, note } = await c.req.json();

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

  // Get next interval_number for this workout
  const maxInterval = await db
    .select({ max: sql<number>`MAX(${intervalsTable.interval_number})` })
    .from(intervalsTable)
    .where(eq(intervalsTable.workout_id, workout[0].id));

  const nextIntervalNumber = (maxInterval[0]?.max ?? 0) + 1;

  const inserted = await db
    .insert(intervalsTable)
    .values({
      workout_id: workout[0].id,
      interval_number: nextIntervalNumber,
      distance_m,
      time_s,
      note,
    })
    .returning();

  const {
    interval_number,
    distance_m: dist,
    time_s: t,
    note: n,
    createdAt,
    updatedAt,
  } = inserted[0];

  return c.json({
    interval: {
      interval_number,
      distance_m: dist,
      time_s: t,
      note: n,
      createdAt,
      updatedAt,
    },
  });
});

// Get, update, delete a single interval
intervalsApp
  .get("/:slug/interval/:interval_id", async (c) => {
    const context = await getUserAndDb(c);
    if (!context) return c.json({ error: "Not logged in" }, 401);
    const { session, db } = context;
    const { slug, interval_id } = c.req.param();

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

    const interval = await db
      .select()
      .from(intervalsTable)
      .where(
        and(
          eq(intervalsTable.interval_number, Number(interval_id)),
          eq(intervalsTable.workout_id, workout[0].id),
        ),
      );

    if (!interval[0]) return c.json({ error: "Interval not found" }, 404);

    return c.json({ interval: interval[0] });
  })
  .put("/:slug/interval/:interval_id", async (c) => {
    const context = await getUserAndDb(c);
    if (!context) return c.json({ error: "Not logged in" }, 401);
    const { session, db } = context;
    const { slug, interval_id } = c.req.param();
    const body = await c.req.json();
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

    const updated = await db
      .update(intervalsTable)
      .set(body)
      .where(
        and(
          eq(intervalsTable.interval_number, Number(interval_id)),
          eq(intervalsTable.workout_id, workout[0].id),
        ),
      )
      .returning();

    return c.json({ interval: updated[0] });
  })
  .delete("/:slug/interval/:interval_id", async (c) => {
    const context = await getUserAndDb(c);
    if (!context) return c.json({ error: "Not logged in" }, 401);
    const { session, db } = context;
    const { slug, interval_id } = c.req.param();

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

    await db
      .delete(intervalsTable)
      .where(
        and(
          eq(intervalsTable.interval_number, Number(interval_id)),
          eq(intervalsTable.workout_id, workout[0].id),
        ),
      );

    return c.json({ success: true });
  });

export default intervalsApp;
