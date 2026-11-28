import type { Database } from "@/types/database.types";

export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type ProductAttributeOption = Database["public"]["Tables"]["product_attribute_options"]["Row"];
export type ProductAttributeOptionType = ProductAttributeOption["option_type"];

export type ServiceErrorCode =
  | "SUPABASE_NOT_CONFIGURED"
  | "SUPABASE_QUERY_FAILED";

export type ServiceResult<T> =
  | { data: T; error: null }
  | { data: null; error: { code: ServiceErrorCode; message: string } };
