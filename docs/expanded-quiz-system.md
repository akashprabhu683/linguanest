# Phase 14 — Expanded quiz system

## Scope

Extend the existing lesson exercise engine while retaining multiple-choice, fill-in-the-blank, and listening compatibility.

## Added exercise formats

### Matching pairs
- Admin enters one pair per line in the form `item :: meaning`.
- The protected expected answer is a JSON object mapping each left-side item to its right-side meaning.
- Learners choose a meaning for every item.
- Submission sends a JSON object to the existing `submit_lesson_exercise` RPC.
- Correctness is evaluated against the protected answer key; the key is never returned to the learner.

### Sentence arrangement
- Admin enters the sentence tokens, including punctuation, one token per line in a mixed order.
- The protected expected answer is a JSON array in the intended sentence order.
- Learners tap tokens to build a sentence and can remove selected tokens to reorder.
- Submission sends a JSON array to the existing RPC.

## Compatibility and security

- Existing exercise types and the lesson completion/progress tables remain unchanged.
- The database exercise-type constraint now permits `matching` and `sentence_order`.
- The answer-evaluation RPC still requires an authenticated learner actively enrolled in the lesson language.
- Structured answers are compared as JSONB values against answer keys in the private schema.
- The RPC remains restricted to authenticated callers and uses a fixed empty search path.
- Admin authoring validates structured JSON answers and verifies the option/pair set before saving.
- Existing exercise attempts and learner progress are not reset.

## Acceptance checklist

- [ ] Existing multiple-choice, fill-in-the-blank, and listening lessons still work.
- [ ] Admin can create and publish a matching exercise.
- [ ] Learner can match every pair, submit, receive correct/incorrect feedback, and retry.
- [ ] Admin can create and publish a sentence-arrangement exercise.
- [ ] Learner can assemble, remove, and reorder tokens, submit, receive feedback, and retry.
- [ ] Incorrect structured answers do not mark an exercise complete.
- [ ] Correct structured answers update existing lesson progress and completion.
- [ ] Admin validation rejects malformed JSON and mismatched pair/token data.
- [ ] Non-admin users cannot access admin authoring RPCs; learners cannot read private answer keys.
- [ ] Existing lesson progress remains intact.

## Stopping condition

Phase 14 closes when the above acceptance checks pass in the local browser using learner and admin accounts, after local typecheck and production build pass.
