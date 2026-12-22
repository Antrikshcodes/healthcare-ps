import { z } from "zod";

export const MAX_BYTES = 20 * 1024 * 1024;
export const categories = [
  "Lab Report",
  "Prescription",
  "Medical History",
  "Imaging",
  "Discharge Summary",
  "Vaccination",
  "Other",
] as const;
export const pageSize = 10;
const line = (limit: number) =>
  z
    .string()
    .trim()
    .max(limit)
    .regex(/^[^\p{Cc}]*$/u);
export const recordFields = z.strictObject({
  title: line(200).min(1, "Enter a title."),
  record_type: z.enum(categories),
  provider_name: line(200).nullable(),
  record_date: z.iso
    .date()
    .refine(
      (v) => v >= "1900-01-01" && v <= "9999-12-31",
      "Choose a valid record date.",
    ),
  description: z
    .string()
    .trim()
    .max(4000)
    .refine((v) => !v.includes("\0"))
    .nullable(),
});
export const fileFields = z.strictObject({
  original_file_name: z
    .string()
    .trim()
    .max(200)
    .regex(
      /^[^/\\\p{Cc}\p{Cf}]+\.pdf$/iu,
      "Choose a PDF with a valid file name.",
    ),
  file_size: z.number().int().positive().max(MAX_BYTES),
  mime_type: z.literal("application/pdf"),
});
export function fileDetails(file: File) {
  return {
    original_file_name: file.name,
    file_size: file.size,
    mime_type: file.type,
  };
}
export function formatBytes(bytes: number) {
  return bytes >= 1048576
    ? (bytes / 1048576).toFixed(1) + " MB"
    : bytes >= 1024
      ? Math.ceil(bytes / 1024) + " KB"
      : bytes + " B";
}
const id = z.uuid();
export const command = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("list"),
    term: line(120),
    category: z.enum(["All", ...categories]),
    ordering: z.enum(["recent", "oldest", "alpha", "latest"]),
    page: z.number().int().min(0).max(100000),
  }),
  z.strictObject({
    action: z.literal("reserve"),
    fields: recordFields,
    file: fileFields,
  }),
  z.strictObject({ action: z.literal("publish"), id }),
  z.strictObject({ action: z.literal("edit"), id, fields: recordFields }),
  z.strictObject({ action: z.literal("access"), id }),
  z.strictObject({
    action: z.literal("remove"),
    id,
    expected: z.enum(["pending", "ready", "deleting"]),
  }),
  z.strictObject({ action: z.literal("unfinished") }),
]);
export type Command = z.infer<typeof command>;
export type Fields = z.infer<typeof recordFields>;
export type RecordFile = Fields &
  z.infer<typeof fileFields> & { id: string; created_at: string };
export type RecordPage = { items: RecordFile[]; total: number };
export type Incomplete = {
  id: string;
  title: string;
  file_state: "pending" | "deleting";
  created_at: string;
};
export type Reservation = { id: string; path: string };
export type RecordRow = RecordFile & {
  user_id: string;
  file_state: "pending" | "ready" | "deleting";
  storage_path: string;
};
