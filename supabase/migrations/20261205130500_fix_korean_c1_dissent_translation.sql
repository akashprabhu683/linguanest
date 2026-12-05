-- Correct the Korean lesson translation wording.
update public.lessons
set content=jsonb_set(
  content,
  '{sections,0,body}',
  to_jsonb('이 제안의 목표에는 동의하지만, 현재 이용 가능한 근거만으로는 실행 가능성을 아직 확인할 수 없습니다. 도입하기 전에 측정 가능한 성공 기준과 위험 검토를 포함한 제한적인 시범 운영을 권합니다.'::text),
  false
)
where language_code='ko'
  and slug='c1-professional-dissent-evidence';
