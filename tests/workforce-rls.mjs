import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

const db=new PGlite();
await db.waitReady;
await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$; grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
for (const migration of ['001_phase3.sql','004_project_teams.sql','006_workforce_foundation.sql']) await db.exec(await readFile('supabase/'+migration,'utf8'));
const owner='11111111-1111-4111-8111-111111111111', viewer='22222222-2222-4222-8222-222222222222', project='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', worker='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', request='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
await db.exec(`insert into auth.users values ('${owner}',now()),('${viewer}',now()); set role authenticated; select set_config('request.jwt.claim.sub','${owner}',false); insert into public.yb_projects(id,name) values ('${project}','test'); select public.yb_invite_member('${project}','${viewer}','viewer'); insert into public.yb_workers(id,project_id,name,role) values ('${worker}','${project}','worker','worker'); insert into public.yb_attendance(project_id,worker_id,work_date,status,daily_wage_tomans) values ('${project}','${worker}','2024-11-21','half',1000000); insert into public.yb_payroll_transactions(project_id,worker_id,request_id,period_year,period_month,kind,amount_tomans,transaction_date) values ('${project}','${worker}','${request}',1403,9,'advance',500000,'2024-11-21');`);
await assert.rejects(db.exec(`insert into public.yb_attendance(project_id,worker_id,work_date,status,daily_wage_tomans) values ('${project}','${worker}','2024-11-21','present',1)`));
await assert.rejects(db.exec(`insert into public.yb_payroll_transactions(project_id,worker_id,request_id,period_year,period_month,kind,amount_tomans,transaction_date) values ('${project}','${worker}','${request}',1403,9,'payment',1,'2024-11-21')`));
await assert.rejects(db.exec('delete from public.yb_payroll_transactions'));
await db.exec(`select set_config('request.jwt.claim.sub','${viewer}',false); select public.yb_accept_invitation('${project}');`);
assert.equal((await db.query('select count(*)::int as n from public.yb_workers')).rows[0].n,0);
assert.equal((await db.query('select count(*)::int as n from public.yb_payroll_transactions')).rows[0].n,0);
await assert.rejects(db.exec(`insert into public.yb_workers(project_id,name,role) values ('${project}','outsider','worker')`));
await db.close();
console.log('PASS workforce owner isolation, immutable transactions and duplicate protections');
