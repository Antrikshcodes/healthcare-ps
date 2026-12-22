import { test } from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const alice = "11111111-1111-4111-8111-111111111111",
  bob = "22222222-2222-4222-8222-222222222222";
const fixtures = [
  [
    "health_records",
    "title, record_type, record_date",
    "'Example','Note',current_date",
    "title",
  ],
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
  await db.exec(`create role anon; create role authenticated; create schema auth;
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
      for (const table of ["profiles", ...fixtures.map((f) => f[0])])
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
    for (const table of ["profiles", ...fixtures.map((f) => f[0])])
      assert.deepEqual(
        await rows(`select * from ${table} where user_id='${bob}'`),
        [],
      );
  });
});
