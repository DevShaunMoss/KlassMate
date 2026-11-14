insert into public.topics (id, title, description, sort_order, published)
values (
  '11111111-1111-4111-8111-111111111111',
  '[SAMPLE] Fractions',
  '[SAMPLE] A starter topic for practising parts, equivalent fractions, comparison, and addition.',
  1,
  true
)
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  sort_order = excluded.sort_order,
  published = excluded.published;

insert into public.lessons (id, topic_id, title, lesson_number, is_free, published)
values
  ('11111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111111', '[SAMPLE] Parts of a fraction', 1, true, true),
  ('11111111-1111-4111-8111-111111111102', '11111111-1111-4111-8111-111111111111', '[SAMPLE] Equivalent fractions', 2, false, true),
  ('11111111-1111-4111-8111-111111111103', '11111111-1111-4111-8111-111111111111', '[SAMPLE] Comparing fractions', 3, false, true),
  ('11111111-1111-4111-8111-111111111104', '11111111-1111-4111-8111-111111111111', '[SAMPLE] Adding and subtracting fractions', 4, false, true)
on conflict (id) do update set
  title = excluded.title,
  lesson_number = excluded.lesson_number,
  is_free = excluded.is_free,
  published = excluded.published;

insert into public.lesson_content (lesson_id, notes_md, summary_md)
values
  (
    '11111111-1111-4111-8111-111111111101',
    '[SAMPLE] A fraction names equal parts of a whole. In 3/5, the numerator 3 counts the parts we have and the denominator 5 counts the equal parts in the whole. The denominator cannot be zero.',
    '[SAMPLE] Numerator = parts counted. Denominator = equal parts in one whole. For example, 3/5 means 3 of 5 equal parts.'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    '[SAMPLE] Equivalent fractions have the same value. Multiply or divide the numerator and denominator by the same non-zero number. For example, 2/3 = 4/6 because both parts were multiplied by 2.',
    '[SAMPLE] Multiply or divide the top and bottom by the same non-zero number to make an equivalent fraction.'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    '[SAMPLE] To compare fractions, write them with a common denominator. For example, 3/4 = 9/12 and 2/3 = 8/12, so 3/4 is greater than 2/3.',
    '[SAMPLE] Use a common denominator to compare. With equal denominators, the fraction with the larger numerator is greater.'
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    '[SAMPLE] To add or subtract fractions with equal denominators, add or subtract the numerators and keep the denominator. For different denominators, first write equivalent fractions with a common denominator. Simplify when possible.',
    '[SAMPLE] Use a common denominator, combine the numerators, keep the denominator, and simplify the result.'
  )
on conflict (lesson_id) do update set
  notes_md = excluded.notes_md,
  summary_md = excluded.summary_md;

insert into public.questions (
  id, lesson_id, question_number, prompt_md, option_a, option_b, option_c, option_d,
  correct_option, worked_solution_md, published
)
values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 1,
   '[SAMPLE] What is 1/2 of 8?', '[SAMPLE] 2', '[SAMPLE] 4', '[SAMPLE] 6', '[SAMPLE] 8',
   'B', '[SAMPLE] One half means divide by 2. 8 ÷ 2 = 4, so the answer is B.', true),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 2,
   '[SAMPLE] Which fraction is equivalent to 1/4?', '[SAMPLE] 2/8', '[SAMPLE] 1/8', '[SAMPLE] 3/8', '[SAMPLE] 4/8',
   'A', '[SAMPLE] Multiply the numerator and denominator of 1/4 by 2: 1/4 = 2/8.', true),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', 3,
   '[SAMPLE] In the fraction 3/5, what is the numerator?', '[SAMPLE] 3', '[SAMPLE] 5', '[SAMPLE] 8', '[SAMPLE] 2',
   'A', '[SAMPLE] The numerator is the top number. In 3/5, the top number is 3.', true),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111102', 1,
   '[SAMPLE] Which fraction is equivalent to 2/3?', '[SAMPLE] 2/6', '[SAMPLE] 3/6', '[SAMPLE] 4/6', '[SAMPLE] 5/6',
   'C', '[SAMPLE] Multiply both the numerator and denominator by 2: 2/3 = 4/6.', true),
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111102', 2,
   '[SAMPLE] What number makes the fractions equivalent: 3/4 = ?/8?', '[SAMPLE] 3', '[SAMPLE] 4', '[SAMPLE] 6', '[SAMPLE] 7',
   'C', '[SAMPLE] The denominator 4 was multiplied by 2 to make 8, so multiply the numerator 3 by 2 as well. The missing number is 6.', true),
  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111103', 1,
   '[SAMPLE] Which fraction is greater, 3/4 or 2/3?', '[SAMPLE] 3/4', '[SAMPLE] 2/3', '[SAMPLE] They are equal', '[SAMPLE] There is not enough information',
   'A', '[SAMPLE] Use denominator 12: 3/4 = 9/12 and 2/3 = 8/12. Since 9/12 is greater than 8/12, 3/4 is greater.', true),
  ('22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111103', 2,
   '[SAMPLE] Which list orders the fractions from least to greatest: 1/3, 1/2, and 2/3?', '[SAMPLE] 2/3, 1/2, 1/3', '[SAMPLE] 1/2, 1/3, 2/3', '[SAMPLE] 1/3, 1/2, 2/3', '[SAMPLE] 1/3, 2/3, 1/2',
   'C', '[SAMPLE] With denominator 6, the fractions are 2/6, 3/6, and 4/6. So the order is 1/3, 1/2, 2/3.', true),
  ('22222222-2222-4222-8222-222222222208', '11111111-1111-4111-8111-111111111104', 1,
   '[SAMPLE] What is 1/4 + 2/4?', '[SAMPLE] 1/4', '[SAMPLE] 2/4', '[SAMPLE] 3/4', '[SAMPLE] 3/8',
   'C', '[SAMPLE] The denominators are equal, so add the numerators and keep the denominator: 1/4 + 2/4 = 3/4.', true),
  ('22222222-2222-4222-8222-222222222209', '11111111-1111-4111-8111-111111111104', 2,
   '[SAMPLE] What is 1/2 + 1/4?', '[SAMPLE] 1/4', '[SAMPLE] 2/4', '[SAMPLE] 3/4', '[SAMPLE] 1/6',
   'C', '[SAMPLE] Write 1/2 as 2/4. Then 2/4 + 1/4 = 3/4.', true),
  ('22222222-2222-4222-8222-222222222210', '11111111-1111-4111-8111-111111111104', 3,
   '[SAMPLE] What is 5/6 - 1/6 in simplest form?', '[SAMPLE] 2/3', '[SAMPLE] 3/6', '[SAMPLE] 4/5', '[SAMPLE] 1/3',
   'A', '[SAMPLE] Subtract the numerators: 5/6 - 1/6 = 4/6. Divide the top and bottom by 2 to get 2/3.', true)
on conflict (id) do update set
  lesson_id = excluded.lesson_id,
  question_number = excluded.question_number,
  prompt_md = excluded.prompt_md,
  option_a = excluded.option_a,
  option_b = excluded.option_b,
  option_c = excluded.option_c,
  option_d = excluded.option_d,
  correct_option = excluded.correct_option,
  worked_solution_md = excluded.worked_solution_md,
  published = excluded.published;
