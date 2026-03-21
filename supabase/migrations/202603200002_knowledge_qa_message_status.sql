alter table public.qa_messages
  add column if not exists status text,
  add column if not exists failure_reason text;

update public.qa_messages
set status = 'completed'
where status is null;

alter table public.qa_messages
  alter column status set default 'completed';

alter table public.qa_messages
  alter column status set not null;

alter table public.qa_messages
  drop constraint if exists qa_messages_status_check;

alter table public.qa_messages
  add constraint qa_messages_status_check
  check (status in ('completed', 'failed'));
