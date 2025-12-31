import {
  serial,
  text,
  pgTable,
  timestamp,
  integer,
  decimal,
} from "drizzle-orm/pg-core";

import { workoutsTable } from "./workouts";

export const intervalsTable = pgTable("intervals", {
  id: serial("id").primaryKey(),
  workout_id: integer("workout_id")
    .references(() => workoutsTable.id)
    .notNull(),
  interval_number: integer("interval_number").notNull(),
  distance_m: decimal("distance_m").notNull(), // distance in meters
  time_s: decimal("time_s").notNull(), // time in seconds
  note: text("note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
