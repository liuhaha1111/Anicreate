create index if not exists idx_entity_snapshots_embedding
on public.entity_snapshots
using ivfflat (embedding extensions.vector_cosine_ops)
with (lists = 100);

create index if not exists idx_document_chunks_embedding
on public.document_chunks
using ivfflat (embedding extensions.vector_cosine_ops)
with (lists = 100);

create or replace function public.match_entity_snapshots(
  target_project_id uuid,
  query_embedding extensions.vector(1536),
  match_count integer default 8
)
returns table (
  id uuid,
  project_id uuid,
  entity_type text,
  entity_id text,
  title text,
  content text,
  semantic_score double precision
)
language sql
stable
set search_path = public, extensions
as $$
  select
    snapshot.id,
    snapshot.project_id,
    snapshot.entity_type,
    snapshot.entity_id,
    snapshot.title,
    snapshot.content,
    1 - (snapshot.embedding <=> query_embedding) as semantic_score
  from public.entity_snapshots as snapshot
  where snapshot.project_id = target_project_id
    and snapshot.embedding is not null
  order by snapshot.embedding <=> query_embedding, snapshot.id
  limit greatest(match_count, 1);
$$;

create or replace function public.match_document_chunks(
  target_project_id uuid,
  query_embedding extensions.vector(1536),
  match_count integer default 12
)
returns table (
  id uuid,
  project_id uuid,
  document_id uuid,
  document_title text,
  chunk_index integer,
  content text,
  semantic_score double precision
)
language sql
stable
set search_path = public, extensions
as $$
  select
    chunk.id,
    chunk.project_id,
    chunk.document_id,
    document.filename as document_title,
    chunk.chunk_index,
    chunk.content,
    1 - (chunk.embedding <=> query_embedding) as semantic_score
  from public.document_chunks as chunk
  join public.documents as document
    on document.id = chunk.document_id
   and document.project_id = chunk.project_id
  where chunk.project_id = target_project_id
    and chunk.embedding is not null
  order by chunk.embedding <=> query_embedding, chunk.id
  limit greatest(match_count, 1);
$$;

grant execute on function public.match_entity_snapshots(uuid, extensions.vector, integer) to authenticated;
grant execute on function public.match_document_chunks(uuid, extensions.vector, integer) to authenticated;
