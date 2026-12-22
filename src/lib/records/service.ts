import type { SupabaseClient } from "@supabase/supabase-js";
import type { Command, RecordRow } from "./contracts";

const table = "health_records";
const bucket = "health-records";
const columns =
  "id,title,record_type,description,provider_name,record_date,original_file_name,file_size,mime_type,created_at";
export const expiresIn = 60;

export class RecordProblem extends Error {
  status: number;
  constructor(message: string, status = 503) {
    super(message);
    this.status = status;
  }
}
function missing(): never {
  throw new RecordProblem("This document isn’t available.", 404);
}
function failed(): never {
  throw new RecordProblem(
    "Records are unavailable. Retry or check the database and Storage setup.",
  );
}
function pathFor(owner: string, id: string) {
  return owner + "/" + id + "/document.pdf";
}

export async function handleRecord(
  client: SupabaseClient,
  owner: string,
  command: Command,
  lifecycle: () => SupabaseClient,
  validate: (blob: Blob, expected: number) => Promise<boolean>,
  pageSize: number,
) {
  if (command.action === "list") {
    const { term, category, ordering, page } = command;
    const start = page * pageSize;
    const { data, error, count } = await client
      .rpc(
        "search_health_records",
        { term, category, ordering },
        { count: "exact" },
      )
      .select(columns)
      .range(start, start + pageSize - 1);
    if (error || !data || count == null) failed();
    return { items: data, total: count };
  }
  if (command.action === "unfinished") {
    const { data, error } = await client
      .from(table)
      .select("id,title,file_state,created_at")
      .eq("user_id", owner)
      .in("file_state", ["pending", "deleting"])
      .order("created_at", { ascending: false })
      .limit(10);
    if (error) failed();
    return data;
  }
  if (command.action === "reserve") {
    const id = crypto.randomUUID(),
      path = pathFor(owner, id);
    const { error } = await lifecycle()
      .from(table)
      .insert({
        ...command.fields,
        ...command.file,
        id,
        user_id: owner,
        storage_path: path,
        file_state: "pending",
      });
    if (error) failed();
    return { id, path };
  }

  const id = command.id;
  const { data: row, error } = await client
    .from(table)
    .select("id,user_id,storage_path,file_state,file_size,mime_type")
    .eq("user_id", owner)
    .eq("id", id)
    .maybeSingle<
      Pick<
        RecordRow,
        | "id"
        | "user_id"
        | "storage_path"
        | "file_state"
        | "file_size"
        | "mime_type"
      >
    >();
  if (error) failed();
  if (
    !row ||
    row.id !== id ||
    row.user_id !== owner ||
    row.storage_path !== pathFor(owner, id) ||
    row.mime_type !== "application/pdf"
  )
    missing();
  const path = row.storage_path;

  // Elevated writes have both the verified user and the previous state as preconditions.
  async function transition(from: string, to: string) {
    const { data, error } = await lifecycle()
      .from(table)
      .update({ file_state: to })
      .eq("user_id", owner)
      .eq("id", id)
      .eq("file_state", from)
      .select("id")
      .maybeSingle();
    if (error) failed();
    if (data?.id !== id)
      throw new RecordProblem("Record changed. Refresh and retry.", 409);
  }
  if (command.action === "edit") {
    if (row.file_state !== "ready") missing();
    const { data, error } = await client
      .from(table)
      .update(command.fields)
      .eq("id", id)
      .eq("user_id", owner)
      .eq("file_state", "ready")
      .select("id")
      .maybeSingle();
    if (error) failed();
    if (data?.id !== id) missing();
    return { id };
  }
  const files = client.storage.from(bucket);
  if (command.action === "access") {
    if (row.file_state !== "ready") missing();
    const { data, error } = await files.createSignedUrl(path, expiresIn);
    if (error || !data?.signedUrl)
      throw new RecordProblem("Couldn’t open the private file. Please retry.");
    return { url: data.signedUrl };
  }
  async function discard() {
    const { error } = await files.remove([path]);
    if (error)
      throw new RecordProblem(
        "Storage removal failed. Retry deletion under Unfinished records.",
      );
    // Some Storage implementations return an empty success for missing or inaccessible files.
    const result = await lifecycle().rpc("finish_record_deletion", {
      patient: owner,
      record: id,
    });
    if (result.error || result.data !== true)
      throw new RecordProblem(
        "Deletion is incomplete. Retry under Unfinished records.",
      );
  }
  if (command.action === "remove") {
    if (command.expected !== row.file_state)
      throw new RecordProblem("Record changed. Refresh before deleting.", 409);
    if (row.file_state !== "deleting")
      await transition(row.file_state, "deleting");
    await discard();
    return { id };
  }
  if (row.file_state !== "pending") missing();
  const file = await files.download(path);
  if (file.error || !file.data)
    throw new RecordProblem(
      "Couldn’t verify the upload. Review Unfinished records.",
    );
  if (!(await validate(file.data, row.file_size))) {
    await transition("pending", "deleting");
    await discard();
    throw new RecordProblem(
      "This PDF is damaged, encrypted or unsupported. Choose a different file.",
      422,
    );
  }
  await transition("pending", "ready");
  return { id };
}
