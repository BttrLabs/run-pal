import { serial, text, pgTable, timestamp, integer } from "drizzle-orm/pg-core";
import { user } from "@/db/schema/auth";

export const workoutsTable = pgTable("workouts", {
  id: serial("id").primaryKey(),
  user_id: text("user_id").references(() => user.id),
  workout_number: integer("workout_number"),
  name: text("name"),
  description: text("description"),
  slug: text("slug"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
