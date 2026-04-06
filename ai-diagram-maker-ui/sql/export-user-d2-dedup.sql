-- Export & dedupe D2 code for a user
--
-- What it does:
-- - Fetches all D2 code stored in public."DiagramRevision" for a given userId (database storage only)
-- - Splits any rows that accidentally contain multiple diagrams pasted back-to-back (repeated title blocks)
-- - Dedupes "minor tweak" copies using:
--     (1) title signature (markdown # header inside title label), AND
--     (2) one stable structure signature (global shape + direction + top-level object ids)
-- - Keeps the newest copy for each dedupe key
-- - Returns a single combined document with a separator between each unique D2 block
--
-- How to use:
--   1) Run this file once in Supabase SQL Editor to create the function.
--   2) Call the function:
--        select public.export_user_d2_unique_document('<USER_ID>');

create or replace function public.export_user_d2_unique_document(
  p_user_id text,
  p_separator text default E'\n\n-----\n\n',
  p_max_top_level_ids int default 40
)
returns text
language sql
stable
as $$
with all_revisions as (
  select
    w."userId" as user_id,
    d.id as diagram_id,
    d.title as diagram_title,
    r.id as revision_id,
    r.version,
    r."createdAt" as created_at,
    regexp_replace(r."diagramCode", E'\r\n?', E'\n', 'g') as code
  from public."Workspace" w
  join public."Diagram" d on d."workspaceId" = w.id
  join public."DiagramRevision" r on r."diagramId" = d.id
  where w."userId" = p_user_id
    and r."storageType" = 'database'
    and r."diagramCode" is not null
),

-- Split on each new title block. This fixes cases where the same diagram is pasted twice in one stored string.
-- Works for:
--   - single title: yields one block
--   - repeated title: yields multiple blocks
split_blocks as (
  select
    diagram_id,
    diagram_title,
    revision_id,
    version,
    created_at,
    case
      when parts.ord = 1 and code !~ E'(?m)^\\s*title\\s*:\\s*\\{' then parts.part
      when parts.ord > 1 then 'title: {' || parts.part
      else null
    end as block_code
  from all_revisions
  cross join lateral (
    select part, ord
    from regexp_split_to_table(code, E'(?m)^\\s*title\\s*:\\s*\\{') with ordinality as t(part, ord)
  ) parts
),

blocks as (
  select
    diagram_id,
    diagram_title,
    revision_id,
    version,
    created_at,
    btrim(block_code) as code
  from split_blocks
  where block_code is not null
    and btrim(block_code) <> ''
),

-- Extract markdown from title label (label: |md ... |), then grab the first "# Heading" line as title signature.
-- Fallback: first 4 non-empty, non-comment lines.
with_title_sig as (
  select
    *,
    regexp_replace(
      coalesce(
        nullif(
          (
            select
              regexp_replace(
                coalesce(substring(md from E'(?m)^\\s*#\\s*(.+)$'), ''),
                E'\\s+',
                ' ',
                'g'
              )
            from (
              select substring(code from E'(?ms)^\\s*title\\s*:\\s*\\{.*?label\\s*:\\s*\\|md\\s*(.*?)\\n\\s*\\|') as md
            ) x
          ),
          ''
        ),
        (
          select coalesce(string_agg(regexp_replace(btrim(l), E'\\s+', ' ', 'g'), E'\\n' order by ord), '')
          from (
            select l, ord
            from regexp_split_to_table(code, E'\\n') with ordinality as t(l, ord)
            where btrim(l) <> ''
              and left(btrim(l), 1) <> '#'
            order by ord
            limit 4
          ) s
        )
      ),
      E'\\s+',
      ' ',
      'g'
    ) as title_key
  from blocks
),

-- Extract global "shape:" (sequence diagrams often use this), and global "direction:".
-- Extract top-level object ids (users:, posts:, Start:, etc.) excluding title.
with_structure_sig as (
  select
    *,
    regexp_replace(coalesce(substring(code from E'(?m)^\\s*shape\\s*:\\s*.*$'), ''), E'\\s+', ' ', 'g') as global_shape_key,
    regexp_replace(coalesce(substring(code from E'(?m)^\\s*direction\\s*:\\s*.*$'), ''), E'\\s+', ' ', 'g') as direction_key,
    (
      select coalesce(string_agg(obj_id, ',' order by obj_id), '')
      from (
        select distinct
          (regexp_match(line, E'^\\s*([A-Za-z_][\\w.-]*)\\s*:\\s*\\{'))[1] as obj_id
        from regexp_split_to_table(code, E'\\n') as line
        where line ~ E'^\\s*[A-Za-z_][\\w.-]*\\s*:\\s*\\{'
          and line !~ E'^\\s*title\\s*:'
        limit p_max_top_level_ids
      ) s
      where obj_id is not null and obj_id <> ''
    ) as top_level_ids_key
  from with_title_sig
),

keyed as (
  select
    *,
    (title_key || '|' || global_shape_key || '|' || direction_key || '|' || top_level_ids_key) as dedupe_key
  from with_structure_sig
  where btrim(title_key) <> ''
    and btrim(top_level_ids_key) <> ''
),

-- Keep newest version for each dedupe key (minor tweaks collapse into one).
-- If you prefer earliest, change desc -> asc.
deduped as (
  select distinct on (dedupe_key)
    created_at,
    code
  from keyed
  order by dedupe_key, created_at desc, version desc
)

select coalesce(string_agg(code, p_separator order by created_at desc), '')
from deduped;
$$;
