import { spawnSync } from 'node:child_process'
import path from 'node:path'

const offlineScripts = [
  'scripts/qa/verify_foundation_audit.mjs',
  'scripts/qa/verify_foundations_acceptance.mjs',
  'scripts/qa/verify_matching_and_sentence_order.mjs',
  'scripts/qa/verify_phase13_acceptance.mjs',
  'scripts/qa/verify_phase14_acceptance.mjs',
  'scripts/qa/verify_targeted_foundation_retest.mjs',
  'scripts/qa/verify_safety_and_auth_logic.mjs',
  'scripts/qa/verify_lesson_experience_2.mjs',
  'scripts/qa/verify_adaptive_review.mjs',
  'scripts/qa/verify_learning_insights.mjs',
  'scripts/qa/verify_activity_calendar.mjs',
  'scripts/qa/verify_curriculum_quality.mjs',
  'scripts/qa/verify_curriculum_improvement.mjs',
  'scripts/qa/verify_lesson_publishing_readiness.mjs',
  'scripts/qa/verify_lesson_content_validation.mjs',
  'scripts/qa/verify_lesson_issue_reporting.mjs',
  'scripts/qa/verify_learner_feedback_center.mjs',
  'scripts/qa/verify_curriculum_search.mjs',
  'scripts/qa/verify_learning_hub_search.mjs',
  'scripts/qa/verify_learning_hub_lifecycle.mjs',
  'scripts/qa/verify_phase1_auth_language_onboarding.mjs',
  'scripts/qa/verify_english_vocabulary_access.mjs',
  'scripts/qa/verify_phase5_quiz_coverage.mjs',
  'scripts/qa/verify_gamification_phase7.mjs',
  'scripts/qa/verify_admin_lesson_deletion.mjs',
  'scripts/qa/verify_quiz_sessions.mjs',
  'scripts/qa/verify_admin_user_access.mjs',
  'scripts/qa/verify_bilingual_advanced_examples.mjs',
  'scripts/qa/verify_english_quiz_diversity.mjs',
  'scripts/qa/verify_foreign_key_indexes.mjs',
]

console.log(`Running ${offlineScripts.length} offline QA scripts...\\n`)

for (const script of offlineScripts) {
  const fullPath = path.resolve(script)
  console.log(`>>> [RUN] ${script}`)
  const result = spawnSync(process.execPath, [fullPath], { stdio: 'inherit' })
  if (result.status !== 0) {
    console.error(`\\n[FAIL] ${script} exited with code ${result.status ?? 1}`)
    process.exit(result.status ?? 1)
  }
  console.log(`<<< [PASS] ${script}\\n`)
}

console.log(`=================================================================`)
console.log(`OFFLINE QA SUMMARY: ${offlineScripts.length}/${offlineScripts.length} PASSED`)
console.log(`=================================================================`)
