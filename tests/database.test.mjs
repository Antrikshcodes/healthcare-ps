import { test } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const alice = "11111111-1111-4111-8111-111111111111",
  bob = "22222222-2222-4222-8222-222222222222";
const fixtures = [
  [
    "appointments",
    "title, appointment_type, appointment_at",
    "'Example','Office',now()",
    "title",
  ],
  [
    "medications",
    "name, dosage, frequency, start_date",
    "'Example','Sample','Sample',current_date",
    "name",
  ],
];
test("migrations enforce patient isolation in PostgreSQL", async (t) => {
  const db = await PGlite.create();
  t.after(() => db.close());
  // Reproduce the Supabase role and identity boundary without a network connection.
  await db.exec(`create role service_role bypassrls;create role anon; create role authenticated; create schema auth;
create schema storage;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text,primary key(bucket_id,name));
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated;
grant select,insert,update,delete on storage.objects to anon,authenticated;
create policy unrelated_permissive on storage.objects for all to public using (true) with check (true);
create table auth.users(id uuid primary key,email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid stable language sql as
$$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to authenticated,anon;
insert into auth.users values ('${alice}','alice@example.test','{"full_name":"Alice Example"}');`);
  const dir = new URL("../supabase/migrations/", import.meta.url);
  for (const name of (await readdir(dir))
    .filter((n) => n.endsWith(".sql"))
    .sort())
    await db.exec(await readFile(new URL(name, dir), "utf8"));
  const rows = async (sql) => (await db.query(sql)).rows;
  const login = async (id) => {
    await db.exec("reset role;set role authenticated;");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  };
  const denied = (sql) =>
    assert.rejects(() => db.query(sql), { code: "42501" });
  await t.test(
    "backfill, signup and email sync use the auth account",
    async () => {
      await db.exec(
        `insert into auth.users values ('${bob}','bob@example.test','{"full_name":" Bob Example ","user_id":"${alice}"}');update auth.users set email='new@example.test' where id='${bob}'`,
      );
      assert.deepEqual(
        await rows("select full_name,email from profiles order by full_name"),
        [
          { full_name: "Alice Example", email: "alice@example.test" },
          { full_name: "Bob Example", email: "new@example.test" },
        ],
      );
    },
  );
  await t.test(
    "anonymous and missing identities cannot read any rows",
    async () => {
      await db.exec("set role anon");
      for (const table of [
        "profiles",
        "health_records",
        ...fixtures.map((f) => f[0]),
      ])
        await denied("select * from " + table);
      await login("");
      assert.deepEqual(await rows("select * from profiles"), []);
    },
  );
  await t.test(
    "profile edits cannot alter identity or reach a second owner",
    async () => {
      await login(alice);
      assert.deepEqual(await rows("select user_id from profiles"), [
        { user_id: alice },
      ]);
      assert.equal(
        (await db.query("update profiles set full_name='Edited'")).affectedRows,
        1,
      );
      await denied(`update profiles set user_id='${bob}'`);
      await denied("update profiles set email='bogus@example.test'");
      await denied("delete from profiles");
      await denied("insert into profiles default values");
      await login(bob);
      assert.equal(
        (await rows("select full_name from profiles"))[0].full_name,
        "Bob Example",
      );
    },
  );
  const record = "33333333-3333-4333-8333-333333333333";
  const path = alice + "/" + record + "/document.pdf";
  const reserve = `insert into public.health_records(id,user_id,title,record_type,record_date,file_state,storage_path,mime_type,file_size,original_file_name) values ('${record}','${alice}','Sample','Lab Report',current_date,'pending','${path}','application/pdf',900,'test.pdf')`;
  const put = (name) =>
    "insert into storage.objects values ('health-records','" + name + "')";
  const finish = `select public.finish_record_deletion('${alice}','${record}') as removed`;
  await t.test(
    "private bucket, server-only reservation and immutable pending object",
    async () => {
      await db.exec("reset role");
      assert.deepEqual(
        await rows(
          "select public,file_size_limit,allowed_mime_types from storage.buckets",
        ),
        [
          {
            public: false,
            file_size_limit: 20971520,
            allowed_mime_types: ["application/pdf"],
          },
        ],
      );
      await login(alice);
      await denied(reserve);
      await denied(put(path));
      await db.exec("reset role;" + reserve);
      await login(bob);
      await denied(put(path));
      await login(alice);
      await denied(put(alice + "/other.pdf"));
      await db.query(put(path));
      assert.equal((await rows("select * from storage.objects")).length, 1);
      assert.equal(
        (await db.query("update storage.objects set name='other'"))
          .affectedRows,
        0,
      );
      await denied("update health_records set file_state='ready'");
      assert.equal(
        (await rows("select * from search_health_records('','All','recent')"))
          .length,
        0,
      );
    },
  );
  await t.test(
    "ready records are searchable and editable only by the owner",
    async () => {
      await db.exec("reset role; update health_records set file_state='ready'");
      await login(alice);
      assert.equal(
        (
          await rows(
            "select * from search_health_records('samp','Lab Report','recent')",
          )
        ).length,
        1,
      );
      assert.equal(
        (await db.query("update health_records set title='Edited'"))
          .affectedRows,
        1,
      );
      await denied("update health_records set storage_path='other'");
      await denied("delete from health_records");
      await denied(finish);
      assert.equal(
        (await db.query("delete from storage.objects")).affectedRows,
        0,
      );
      await login(bob);
      assert.deepEqual(await rows("select * from health_records"), []);
      assert.deepEqual(
        await rows("select * from search_health_records('','All','recent')"),
        [],
      );
      assert.equal(
        (await db.query("update health_records set title='other'"))
          .affectedRows,
        0,
      );
      assert.deepEqual(await rows("select * from storage.objects"), []);
      await db.exec("reset role;set role anon");
      assert.deepEqual(await rows("select * from storage.objects"), []);
    },
  );
  await t.test(
    "partial deletion retains metadata until the owner removes the object",
    async () => {
      await db.exec(
        "reset role; update health_records set file_state='deleting'",
      );
      assert.equal((await rows(finish))[0].removed, false);
      await login(bob);
      assert.equal(
        (await db.query("delete from storage.objects")).affectedRows,
        0,
      );
      await login(alice);
      assert.equal(
        (await db.query("delete from storage.objects")).affectedRows,
        1,
      );
      await denied(put(path));
      await db.exec("reset role");
      assert.equal((await rows(finish))[0].removed, true);
    },
  );
  await t.test(
    "owner search filters provider and category, sorts and pages ready records",
    async () => {
      await db.exec(`reset role;
    insert into health_records(id,user_id,title,record_type,record_date,provider_name,file_state,storage_path,mime_type,file_size,original_file_name)
    select id,'${alice}',title,category,day::date,'Sample Clinic','ready','${alice}/'||id::text||'/document.pdf','application/pdf',900,'test.pdf'
    from (values
      (gen_random_uuid(),'Zebra','Other','2026-01-01'),
      (gen_random_uuid(),'Alpha','Lab Report','2026-01-03'),
      (gen_random_uuid(),'Beta','Lab Report','2026-01-02')
    ) as sample(id,title,category,day);`);
      await login(alice);
      const titles = async (args) =>
        (await rows("select title from search_health_records" + args)).map(
          (r) => r.title,
        );
      assert.deepEqual(await titles("('clinic','All','oldest')"), [
        "Zebra",
        "Beta",
        "Alpha",
      ]);
      assert.deepEqual(await titles("('LAB','All','recent')"), [
        "Alpha",
        "Beta",
      ]);
      assert.deepEqual(
        await titles("('','Lab Report','alpha') limit 1 offset 1"),
        ["Beta"],
      );
      assert.deepEqual(await titles("('%','All','recent')"), []);
      await login(bob);
      assert.deepEqual(await titles("('clinic','All','recent')"), []);
    },
  );
  for (const [table, columns, values, field] of fixtures)
    await t.test(
      table + " isolates reads, inserts, updates and deletes",
      async () => {
        await login(alice);
        const insert = `insert into ${table} (${columns}) values (${values})`;
        const [row] = await rows(insert + " returning id,user_id");
        assert.equal(row.user_id, alice);
        await denied(
          `insert into ${table} (${columns},user_id) values (${values},'${bob}')`,
        );
        await denied(`update ${table} set user_id='${bob}'`);
        assert.equal(
          (await db.query(`update ${table} set ${field}='Updated'`))
            .affectedRows,
          1,
        );
        await login(bob);
        assert.deepEqual(await rows("select * from " + table), []);
        assert.equal(
          (
            await db.query(
              `update ${table} set ${field}='Other' where id='${row.id}'`,
            )
          ).affectedRows,
          0,
        );
        assert.equal((await db.query("delete from " + table)).affectedRows, 0);
        await db.query(insert);
        await login(alice);
        assert.equal((await db.query("delete from " + table)).affectedRows, 1);
      },
    );
  await t.test(
    "RLS still rejects reassignment independently of column grants",
    async () => {
      await db.exec(
        "reset role;grant update(user_id) on public.appointments to authenticated;",
      );
      await login(bob);
      await denied(`update appointments set user_id='${alice}'`);
    },
  );
  await t.test("account deletion cascades to patient-owned rows", async () => {
    await db.exec(`reset role;delete from auth.users where id='${bob}'`);
    for (const table of [
      "profiles",
      "health_records",
      ...fixtures.map((f) => f[0]),
    ])
      assert.deepEqual(
        await rows(`select * from ${table} where user_id='${bob}'`),
        [],
      );
  });
});
