import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { intervalsTable } from "@/db/schema/intervals";
import { getUserAndDb } from "@/lib/utils";

const statsApp = new Hono<{ Bindings: CloudflareBindings }>();

// 1. Total distance per day (line chart)
statsApp.get("/distance", async (c) => {
  const context = await getUserAndDb(c);
  if (!context) return c.json({ error: "Not logged in" }, 401);
  const { db } = context;

  const days = 7;
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - days);

  const results = await db
    .select({
      day: sql<string>`DATE(${intervalsTable.createdAt})`,
      total_distance: sql<number>`SUM(${intervalsTable.distance_m})`,
    })
    .from(intervalsTable)
    .where(sql`${intervalsTable.createdAt} >= ${fromDate}`)
    .groupBy(sql`DATE(${intervalsTable.createdAt})`)
    .orderBy(sql`DATE(${intervalsTable.createdAt})`);

  const data = results.map((r) => ({
    day: r.day,
    total_distance: Number(r.total_distance),
  }));

  const last = data[data.length - 1];
  const prev = data.length > 1 ? data[data.length - 2] : null;
  const trend = prev
    ? ((last.total_distance - prev.total_distance) / prev.total_distance) * 100
    : 0;

  return c.json({ data, trend: Number(trend.toFixed(2)) });
});

// 2. Average speed per day (area chart)
statsApp.get("/speed", async (c) => {
  const context = await getUserAndDb(c);
  if (!context) return c.json({ error: "Not logged in" }, 401);
  const { db } = context;

  const days = 7;
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - days);

  const results = await db
    .select({
      day: sql<string>`DATE(${intervalsTable.createdAt})`,
      avg_speed: sql<number>`AVG(${intervalsTable.distance_m} / NULLIF(${intervalsTable.time_s}, 0))`,
    })
    .from(intervalsTable)
    .where(sql`${intervalsTable.createdAt} >= ${fromDate}`)
    .groupBy(sql`DATE(${intervalsTable.createdAt})`)
    .orderBy(sql`DATE(${intervalsTable.createdAt})`);

  const data = results.map((r) => ({
    day: r.day,
    avg_speed: Number(r.avg_speed),
  }));

  const last = data[data.length - 1];
  const prev = data.length > 1 ? data[data.length - 2] : null;
  const trend = prev
    ? ((last.avg_speed - prev.avg_speed) / prev.avg_speed) * 100
    : 0;

  return c.json({ data, trend: Number(trend.toFixed(2)) });
});

// 3. Total intervals per day (bar chart)
statsApp.get("/count", async (c) => {
  const context = await getUserAndDb(c);
  if (!context) return c.json({ error: "Not logged in" }, 401);
  const { db } = context;

  const days = 7;
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - days);

  const results = await db
    .select({
      day: sql<string>`DATE(${intervalsTable.createdAt})`,
      count: sql<number>`COUNT(*)`,
    })
    .from(intervalsTable)
    .where(sql`${intervalsTable.createdAt} >= ${fromDate}`)
    .groupBy(sql`DATE(${intervalsTable.createdAt})`)
    .orderBy(sql`DATE(${intervalsTable.createdAt})`);

  const data = results.map((r) => ({
    day: r.day,
    count: Number(r.count),
  }));

  const last = data[data.length - 1];
  const prev = data.length > 1 ? data[data.length - 2] : null;
  const trend = prev ? ((last.count - prev.count) / prev.count) * 100 : 0;

  return c.json({ data, trend: Number(trend.toFixed(2)) });
});

statsApp.get("/cumulative-distance", async (c) => {
  const context = await getUserAndDb(c);
  if (!context) return c.json({ error: "Not logged in" }, 401);
  const { db } = context;

  const days = Number(c.req.query("days")) || 30;
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - days);

  const intervals = await db
    .select()
    .from(intervalsTable)
    .where(sql`${intervalsTable.createdAt} >= ${fromDate}`)
    .orderBy(intervalsTable.createdAt);

  let cumulative = 0;
  const data = intervals.map((i) => {
    cumulative += Number(i.distance_m);
    return { date: i.createdAt.toISOString(), cumulative_distance: cumulative };
  });

  // calculate single trend based on last two days
  const last = data[data.length - 1];
  const prev = data.length > 1 ? data[data.length - 2] : null;
  const trend = prev
    ? ((last.cumulative_distance - prev.cumulative_distance) /
        prev.cumulative_distance) *
      100
    : 0;

  return c.json({ data, trend: Number(trend.toFixed(2)) });
});

export default statsApp;
