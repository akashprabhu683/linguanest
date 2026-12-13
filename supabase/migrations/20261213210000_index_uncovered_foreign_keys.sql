-- Cover foreign-key lookups that were flagged by the Supabase database advisor.
-- These indexes are additive and safe to apply to populated tables.
create index if not exists lesson_issue_reports_language_code_idx
  on public.lesson_issue_reports (language_code);

create index if not exists lesson_issue_reports_lesson_id_idx
  on public.lesson_issue_reports (lesson_id);

create index if not exists quiz_sessions_language_code_idx
  on public.quiz_sessions (language_code);
