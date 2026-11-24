export type AccountActionState = {
  kind: "error" | "success";
  message: string;
} | null;
