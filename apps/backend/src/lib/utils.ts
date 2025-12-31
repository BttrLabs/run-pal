import { createClient } from "@/db/client";
import { auth } from "@/auth";

export function slugify(text: string): string {
  return text
    .toLowerCase() // lowercase
    .trim() // remove leading/trailing spaces
    .replace(/[^\w\s-]/g, "") // remove non-word chars
    .replace(/\s+/g, "-") // replace spaces with hyphens
    .replace(/--+/g, "-"); // collapse multiple hyphens
}

export async function getUserAndDb(c: any) {
  const authInstance = auth(c.env);
  const headers = new Headers();
  for (const [key, value] of c.req.raw.headers) headers.append(key, value);
  const session = await authInstance.api.getSession({ headers });
  if (!session) return null;
  const db = createClient(c.env.DATABASE_URL);
  return { session, db };
}
