import { supabase } from "./supabase";
// Supabase limits individual responses. Read in pages instead of silently truncating catalogs.
export async function readRows<T>(
  table: "resources" | "activities" | "projects" | "profiles",
  order: string,
) {
  const result: T[] = [];
  for (let start = 0; ; start += 500) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .order(order)
      .order("id")
      .range(start, start + 499);
    if (error) throw error;
    const page = (data || []) as unknown as T[];
    result.push(...page);
    if (page.length < 500) return result;
  }
}
