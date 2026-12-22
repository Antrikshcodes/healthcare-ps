import { fetchPrivatePdf } from "../src/lib/records/download.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { PDFDocument, PDFName } from "pdf-lib";
import { randomUUID } from "node:crypto";
import {
  command,
  recordFields,
  fileFields,
  MAX_BYTES,
} from "../src/lib/records/contracts.ts";
import { validPdf } from "../src/lib/records/pdf.ts";
import { handleRecord } from "../src/lib/records/service.ts";

const patient = randomUUID(),
  id = randomUUID();
const path = patient + "/" + id + "/document.pdf";
const fields = {
  title: "Fictional",
  provider_name: null,
  record_date: "2026-12-20",
  record_type: "Lab Report",
  description: null,
};
const file = {
  original_file_name: "example.pdf",
  mime_type: "application/pdf",
  file_size: 1000,
};
function blob(bytes) {
  return new Blob([bytes], { type: "application/pdf" });
}

test("record fields reject invalid dates, blank titles, unknown categories and unexpected owners", () => {
  assert.ok(recordFields.safeParse(fields).success);
  for (const value of [
    { title: " " },
    { title: "x".repeat(201) },
    { provider_name: "x".repeat(201) },
    { record_date: "2026-02-31" },
    { record_type: "Hidden" },
    { description: "d".repeat(4001) },
    { user_id: patient },
    { file_state: "ready" },
    { storage_path: path },
  ])
    assert.equal(
      recordFields.safeParse({ ...fields, ...value }).success,
      false,
    );
  assert.equal(
    command.safeParse({ action: "access", id: "123" }).success,
    false,
  );
  assert.equal(
    command.safeParse({ action: "edit", id, fields: { ...fields, id } })
      .success,
    false,
  );
});
test("file validation caps the byte count and rejects path components, MIME confusion and empty files", () => {
  assert.ok(fileFields.safeParse({ ...file, file_size: MAX_BYTES }).success);
  for (const value of [
    { file_size: MAX_BYTES + 1 },
    { file_size: 0 },
    { mime_type: "text/html" },
    { original_file_name: "x.pdf.exe" },
    { original_file_name: "../x.pdf" },
    { original_file_name: "folder\\x.pdf" },
  ])
    assert.equal(fileFields.safeParse({ ...file, ...value }).success, false);
});
test("server checks the actual PDF bytes, length, type, trailer, cross-reference and page structure", async () => {
  const pdf = await PDFDocument.create();
  pdf.addPage().drawText("Example");
  const bytes = await pdf.save();
  assert.equal(await validPdf(blob(bytes), bytes.length), true);
  assert.equal(
    await validPdf(new Blob([bytes], { type: "text/plain" }), bytes.length),
    false,
  );
  assert.equal(await validPdf(blob(bytes), bytes.length + 1), false);
  const classic = await pdf.save({ useObjectStreams: false });
  assert.equal(await validPdf(blob(classic), classic.length), true);
  for (const bad of [
    bytes.slice(0, -20),
    new Uint8Array(100),
    Buffer.from("%PDF-1.7\n1 0 obj\nplaceholder\nstartxref\n9\n%%EOF"),
  ]) {
    assert.equal(await validPdf(blob(bad), bad.length), false);
  }
  pdf.catalog.set(
    PDFName.of("OpenAction"),
    pdf.context.obj({ S: "JavaScript", JS: "Disabled" }),
  );
  const nested = await pdf.save();
  assert.equal(await validPdf(blob(nested), nested.length), false);
  pdf.catalog.delete(PDFName.of("OpenAction"));
  pdf.catalog.set(PDFName.of("JS"), PDFName.of("Disabled"));
  const active = await pdf.save();
  assert.equal(await validPdf(blob(active), active.length), false);
});
function fixture(state = "ready", overrides = {}) {
  let row = {
    ...file,
    ...fields,
    user_id: patient,
    id,
    file_state: state,
    storage_path: path,
    ...overrides,
  };
  const calls = [];
  const storage = {
    async createSignedUrl(key, ttl) {
      calls.push(["sign", key, ttl]);
      return { data: { signedUrl: "https://example.test/temporary" } };
    },
    async remove(paths) {
      calls.push(["remove", ...paths]);
      return { data: [] };
    },
    async download(key) {
      calls.push(["download", key]);
      return { data: blob("sample") };
    },
  };
  const client = {
    storage: {
      from: (bucket) => {
        assert.equal(bucket, "health-records");
        return storage;
      },
    },
    from(table) {
      assert.equal(table, "health_records");
      const where = {};
      let patch;
      return {
        select() {
          return this;
        },
        eq(k, v) {
          where[k] = v;
          return this;
        },
        update(value) {
          patch = value;
          return this;
        },
        async insert(value) {
          calls.push(["insert", value]);
          return { error: null };
        },
        async maybeSingle() {
          if (patch) {
            assert.deepEqual(where, {
              id,
              user_id: patient,
              file_state: row.file_state,
            });
            calls.push(["update", patch]);
            row = { ...row, ...patch };
          }
          // Return even an unrelated row to check defense in depth beyond RLS.
          return { data: row };
        },
      };
    },
    async rpc(name, args) {
      calls.push([name, args]);
      return { data: true };
    },
  };
  const run = (cmd, check = async () => true) =>
    handleRecord(client, patient, command.parse(cmd), () => client, check, 10);
  return { calls, run, storage, client };
}
test("reservations choose a fresh ID and bind the PDF path to the server account", async () => {
  const { run, calls } = fixture();
  const result = await run({ action: "reserve", fields, file });
  assert.equal(result.path, patient + "/" + result.id + "/document.pdf");
  assert.equal(calls[0][1].file_state, "pending");
  assert.equal(calls[0][1].user_id, patient);
});
test("authorization denies foreign or inconsistent rows before signing, changing, publishing or removing", async () => {
  for (const override of [
    { user_id: randomUUID() },
    { storage_path: "wrong" },
    { id: randomUUID() },
  ]) {
    const { run, calls } = fixture("ready", override);
    for (const cmd of [
      { action: "access", id },
      { action: "edit", id, fields },
      { action: "remove", id, expected: "ready" },
      { action: "publish", id },
    ])
      await assert.rejects(run(cmd), { status: 404 });
    assert.deepEqual(calls, []);
  }
});
test("only a ready owned file gets a 60-second signed URL", async () => {
  const { run, calls } = fixture();
  await run({ action: "access", id });
  assert.deepEqual(calls, [["sign", path, 60]]);
  await assert.rejects(fixture("pending").run({ action: "access", id }), {
    status: 404,
  });
});
test("publication checks the stored file first and cancellation cannot undo a completed upload", async () => {
  const { run, calls } = fixture("pending");
  await run(
    { action: "publish", id },
    async (data, expected) =>
      expected === 1000 && (await data.text()) === "sample",
  );
  assert.deepEqual(calls, [
    ["download", path],
    ["update", { file_state: "ready" }],
  ]);
  await assert.rejects(run({ action: "remove", id, expected: "pending" }), {
    status: 409,
  });
});
test("invalid file is discarded before it can appear in the library", async () => {
  const { run, calls } = fixture("pending");
  await assert.rejects(
    run({ action: "publish", id }, async () => false),
    { status: 422 },
  );
  assert.deepEqual(
    calls.map((c) => c[0]),
    ["download", "update", "remove", "finish_record_deletion"],
  );
});
test("metadata edit sends only permitted fields on ready records", async () => {
  const { run, calls } = fixture();
  await run({ action: "edit", id, fields });
  assert.deepEqual(calls, [["update", fields]]);
  await assert.rejects(
    fixture("deleting").run({ action: "edit", id, fields }),
    { status: 404 },
  );
});
test("failed Storage delete retains metadata and the deleting state can be retried", async () => {
  const { run, storage, calls } = fixture();
  const original = storage.remove;
  storage.remove = async () => ({
    error: { message: "private provider response" },
  });
  await assert.rejects(
    run({ action: "remove", id, expected: "ready" }),
    /Storage removal failed/,
  );
  assert.deepEqual(calls, [["update", { file_state: "deleting" }]]);
  storage.remove = original;
  await run({ action: "remove", id, expected: "deleting" });
  assert.deepEqual(calls.at(-1), [
    "finish_record_deletion",
    { patient, record: id },
  ]);
});
test("missing Storage confirmation is not a successful delete", async () => {
  const { run, client } = fixture("deleting");
  client.rpc = async () => ({ data: false });
  await assert.rejects(
    run({ action: "remove", id, expected: "deleting" }),
    /incomplete/,
  );
});

test("expired access is reauthorized once and mismatched downloads are rejected", async () => {
  let count = 0;
  const authorize = async () => ({ url: "https://example.test/" + ++count });
  const response = () => new Response(blob("example"));
  const result = await fetchPrivatePdf(
    authorize,
    7,
    undefined,
    async (url, options) => {
      assert.equal(options.cache, "no-store");
      assert.equal(options.credentials, "omit");
      assert.equal(options.referrerPolicy, "no-referrer");
      assert.equal(options.redirect, "error");
      return url.endsWith("/1")
        ? new Response(null, { status: 403 })
        : response();
    },
  );
  assert.equal(await result.text(), "example");
  assert.equal(count, 2);
  assert.equal(
    await fetchPrivatePdf(
      authorize,
      7,
      undefined,
      async () => new Response(null, { status: 400 }),
    ),
    null,
  );
  assert.equal(count, 4);
  assert.equal(await fetchPrivatePdf(authorize, 1, undefined, response), null);
  assert.equal(
    await fetchPrivatePdf(
      authorize,
      7,
      undefined,
      async () => new Response("example"),
    ),
    null,
  );
  assert.equal(count, 6);
});
