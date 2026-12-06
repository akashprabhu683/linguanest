-- Add indexes for foreign-key columns flagged by the Supabase performance advisor.
-- These indexes improve joins and parent-row update/delete checks without changing data.

create index if not exists curriculum_language_stages_stage_code_idx
  on public.curriculum_language_stages (stage_code);

create index if not exists curriculum_stages_prerequisite_stage_code_idx
  on public.curriculum_stages (prerequisite_stage_code);

create index if not exists daily_challenge_progress_language_code_idx
  on public.daily_challenge_progress (language_code);

create index if not exists gamification_settings_language_code_idx
  on public.gamification_settings (language_code);

create index if not exists gamification_xp_events_language_code_idx
  on public.gamification_xp_events (language_code);

create index if not exists learner_stage_progress_language_code_stage_code_idx
  on public.learner_stage_progress (language_code, stage_code);

create index if not exists lesson_attempts_exercise_id_idx
  on public.lesson_attempts (exercise_id);

create index if not exists lesson_progress_lesson_id_idx
  on public.lesson_progress (lesson_id);

create index if not exists lessons_category_code_idx
  on public.lessons (category_code);

create index if not exists user_languages_language_code_idx
  on public.user_languages (language_code);

create index if not exists user_roles_assigned_by_idx
  on public.user_roles (assigned_by);

create index if not exists vocabulary_items_category_code_idx
  on public.vocabulary_items (category_code);

create index if not exists vocabulary_progress_vocabulary_item_id_idx
  on public.vocabulary_progress (vocabulary_item_id);
