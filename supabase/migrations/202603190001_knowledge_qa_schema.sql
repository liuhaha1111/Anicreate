create extension if not exists pgcrypto with schema extensions;
create extension if not exists vector with schema extensions;

create table if not exists public.studios (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.studio_members (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'editor' check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default timezone('utc', now()),
  unique (studio_id, user_id)
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  filename text not null,
  mime_type text not null,
  status text not null default 'uploaded' check (status in ('uploaded', 'processing', 'ready', 'failed')),
  storage_path text not null,
  summary text,
  failure_reason text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (id, project_id)
);

create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null,
  project_id uuid not null,
  chunk_index integer not null check (chunk_index >= 0),
  content text not null,
  token_count integer,
  embedding extensions.vector(1536),
  created_at timestamptz not null default timezone('utc', now()),
  unique (document_id, chunk_index),
  constraint document_chunks_document_project_fk
    foreign key (document_id, project_id)
    references public.documents(id, project_id)
    on delete cascade
);

create table if not exists public.entity_snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  entity_type text not null,
  entity_id text not null,
  title text,
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  embedding extensions.vector(1536),
  created_at timestamptz not null default timezone('utc', now()),
  unique (project_id, entity_type, entity_id)
);

create table if not exists public.qa_sessions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (id, project_id)
);

create table if not exists public.qa_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null,
  project_id uuid not null,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  citations jsonb not null default '[]'::jsonb,
  grounded boolean,
  partial_context boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint qa_messages_session_project_fk
    foreign key (session_id, project_id)
    references public.qa_sessions(id, project_id)
    on delete cascade
);

create table if not exists public.ingestion_jobs (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null,
  project_id uuid not null,
  status text not null default 'queued' check (status in ('queued', 'processing', 'succeeded', 'failed')),
  attempts integer not null default 0 check (attempts >= 0),
  error_message text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint ingestion_jobs_document_project_fk
    foreign key (document_id, project_id)
    references public.documents(id, project_id)
    on delete cascade
);

create index if not exists idx_projects_studio_id on public.projects(studio_id);
create index if not exists idx_documents_project_id on public.documents(project_id);
create index if not exists idx_document_chunks_project_id on public.document_chunks(project_id);
create index if not exists idx_document_chunks_document_id on public.document_chunks(document_id);
create index if not exists idx_entity_snapshots_project_id on public.entity_snapshots(project_id);
create index if not exists idx_qa_sessions_project_id on public.qa_sessions(project_id);
create index if not exists idx_qa_messages_project_id on public.qa_messages(project_id);
create index if not exists idx_qa_messages_session_id on public.qa_messages(session_id);
create index if not exists idx_ingestion_jobs_project_id on public.ingestion_jobs(project_id);
create index if not exists idx_ingestion_jobs_document_id on public.ingestion_jobs(document_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists studios_set_updated_at on public.studios;
create trigger studios_set_updated_at
before update on public.studios
for each row execute procedure public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
before update on public.projects
for each row execute procedure public.set_updated_at();

drop trigger if exists documents_set_updated_at on public.documents;
create trigger documents_set_updated_at
before update on public.documents
for each row execute procedure public.set_updated_at();

drop trigger if exists qa_sessions_set_updated_at on public.qa_sessions;
create trigger qa_sessions_set_updated_at
before update on public.qa_sessions
for each row execute procedure public.set_updated_at();

drop trigger if exists ingestion_jobs_set_updated_at on public.ingestion_jobs;
create trigger ingestion_jobs_set_updated_at
before update on public.ingestion_jobs
for each row execute procedure public.set_updated_at();

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

create or replace function public.is_studio_member(target_studio_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.studio_members member
    where member.studio_id = target_studio_id
      and member.user_id = auth.uid()
  );
$$;

create or replace function public.can_access_project(target_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.projects project
    where project.id = target_project_id
      and public.is_studio_member(project.studio_id)
  );
$$;

create or replace function public.object_project_id(path text)
returns uuid
language sql
stable
set search_path = public
as $$
  select case
    when (storage.foldername(path))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
      then ((storage.foldername(path))[2])::uuid
    else null
  end;
$$;

grant execute on function public.is_studio_member(uuid) to authenticated;
grant execute on function public.can_access_project(uuid) to authenticated;
grant execute on function public.object_project_id(text) to authenticated;

alter table public.studios enable row level security;
alter table public.studio_members enable row level security;
alter table public.projects enable row level security;
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;
alter table public.entity_snapshots enable row level security;
alter table public.qa_sessions enable row level security;
alter table public.qa_messages enable row level security;
alter table public.ingestion_jobs enable row level security;

create policy studios_select
on public.studios
for select
to authenticated
using (public.is_studio_member(id));

create policy studio_members_select
on public.studio_members
for select
to authenticated
using (auth.uid() = user_id or public.is_studio_member(studio_id));

create policy studio_members_insert
on public.studio_members
for insert
to authenticated
with check (auth.uid() = user_id and public.is_studio_member(studio_id));

create policy projects_select
on public.projects
for select
to authenticated
using (public.is_studio_member(studio_id));

create policy projects_insert
on public.projects
for insert
to authenticated
with check (public.is_studio_member(studio_id));

create policy projects_update
on public.projects
for update
to authenticated
using (public.is_studio_member(studio_id))
with check (public.is_studio_member(studio_id));

create policy projects_delete
on public.projects
for delete
to authenticated
using (public.is_studio_member(studio_id));

create policy documents_select
on public.documents
for select
to authenticated
using (public.can_access_project(project_id));

create policy documents_insert
on public.documents
for insert
to authenticated
with check (public.can_access_project(project_id));

create policy documents_update
on public.documents
for update
to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy documents_delete
on public.documents
for delete
to authenticated
using (public.can_access_project(project_id));

create policy document_chunks_select
on public.document_chunks
for select
to authenticated
using (public.can_access_project(project_id));

create policy document_chunks_insert
on public.document_chunks
for insert
to authenticated
with check (public.can_access_project(project_id));

create policy document_chunks_update
on public.document_chunks
for update
to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy document_chunks_delete
on public.document_chunks
for delete
to authenticated
using (public.can_access_project(project_id));

create policy entity_snapshots_select
on public.entity_snapshots
for select
to authenticated
using (public.can_access_project(project_id));

create policy entity_snapshots_insert
on public.entity_snapshots
for insert
to authenticated
with check (public.can_access_project(project_id));

create policy entity_snapshots_update
on public.entity_snapshots
for update
to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy entity_snapshots_delete
on public.entity_snapshots
for delete
to authenticated
using (public.can_access_project(project_id));

create policy qa_sessions_select
on public.qa_sessions
for select
to authenticated
using (public.can_access_project(project_id));

create policy qa_sessions_insert
on public.qa_sessions
for insert
to authenticated
with check (public.can_access_project(project_id));

create policy qa_sessions_update
on public.qa_sessions
for update
to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy qa_sessions_delete
on public.qa_sessions
for delete
to authenticated
using (public.can_access_project(project_id));

create policy qa_messages_select
on public.qa_messages
for select
to authenticated
using (public.can_access_project(project_id));

create policy qa_messages_insert
on public.qa_messages
for insert
to authenticated
with check (public.can_access_project(project_id));

create policy qa_messages_update
on public.qa_messages
for update
to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy qa_messages_delete
on public.qa_messages
for delete
to authenticated
using (public.can_access_project(project_id));

create policy ingestion_jobs_select
on public.ingestion_jobs
for select
to authenticated
using (public.can_access_project(project_id));

create policy ingestion_jobs_insert
on public.ingestion_jobs
for insert
to authenticated
with check (public.can_access_project(project_id));

create policy ingestion_jobs_update
on public.ingestion_jobs
for update
to authenticated
using (public.can_access_project(project_id))
with check (public.can_access_project(project_id));

create policy ingestion_jobs_delete
on public.ingestion_jobs
for delete
to authenticated
using (public.can_access_project(project_id));

insert into storage.buckets (id, name, public)
values ('qa-documents', 'qa-documents', false)
on conflict (id) do update set public = excluded.public;

create policy qa_documents_select
on storage.objects
for select
to authenticated
using (
  bucket_id = 'qa-documents'
  and public.can_access_project(public.object_project_id(name))
);

create policy qa_documents_insert
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'qa-documents'
  and public.can_access_project(public.object_project_id(name))
);

create policy qa_documents_update
on storage.objects
for update
to authenticated
using (
  bucket_id = 'qa-documents'
  and public.can_access_project(public.object_project_id(name))
)
with check (
  bucket_id = 'qa-documents'
  and public.can_access_project(public.object_project_id(name))
);

create policy qa_documents_delete
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'qa-documents'
  and public.can_access_project(public.object_project_id(name))
);




