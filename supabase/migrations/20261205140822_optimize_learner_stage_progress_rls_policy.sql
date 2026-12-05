drop policy if exists learner_stage_progress_read_own on public.learner_stage_progress;
create policy learner_stage_progress_read_own
on public.learner_stage_progress
for select
to authenticated
using ((select auth.uid()) = user_id);