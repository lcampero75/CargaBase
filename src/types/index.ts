export type Profile = {
  id: string;
  full_name: string;
  role: "admin" | "usuario";
  preferred_currency?: string | null;
};
export type Category = "material" | "mano_obra" | "equipo";
export type Resource = {
  id: string;
  owner_id: string | null;
  code: string;
  description: string;
  unit: string;
  category: Category;
  price: number;
  currency: string;
};
export type Line = {
  resource_id: string;
  description: string;
  unit: string;
  category: Category;
  quantity: number;
  price: number;
  currency: string;
  notes: string;
  conversion?: {
    original_price: number;
    original_currency: string;
    factor: number;
    rate_date: string;
    source: string;
  };
};
export type Rule = {
  id: string;
  name: string;
  percentage: number;
  base:
    | "material"
    | "mano_obra"
    | "equipo"
    | "directo"
    | "acumulado"
    | "seleccion";
  basis?: { categories: Category[]; rule_ids: string[] };
  kind: "costo" | "utilidad" | "impuesto";
};
export type Activity = {
  id: string;
  owner_id: string | null;
  code: string;
  description: string;
  unit: string;
  lines: Line[];
  rules: Rule[];
};
export type Project = {
  id: string;
  owner_id: string;
  name: string;
  client: string;
  location: string;
  currency: string;
  duration_days: number;
};
export type Item = {
  id: string;
  activity_id: string | null;
  description: string;
  unit: string;
  quantity: number;
  lines: Line[];
  rules: Rule[];
};
export type Version = {
  id: string;
  budget_id: string;
  number: number;
  status: "borrador" | "aprobado" | "cerrado";
  currency: string;
  duration_days: number;
  markup: number;
  round_step: number;
  rules: Rule[];
  items: Item[];
  fx_history?: FxAudit[];
};

export type FxAudit = {
  from: string;
  to: string;
  factor: number;
  source: string;
  rate_date: string;
  converted_at: string;
  rates: Record<string, number>;
};
