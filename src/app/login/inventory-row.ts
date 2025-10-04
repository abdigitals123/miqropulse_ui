export interface InventoryRow {
    id: number;
  name: string;
  generic_name?: string | null;
  batch?: string | null;
  stock: number | null;
  reorder_level?: number | null;
  price?: number | null;
  mrp?: number | null;
  purchase_price?: number | null;
  sale_price?: number | null;
  expiry?: string | null;   // YYYY-MM-DD
  days_left?: number | null;
  days_over?: number | null;
}
