-- Form 1 Mathematics Topic 1.2: Integers.
-- The 2024 syllabus places Integers after Numbers and specifies the four
-- operations in real-life situations. Stable IDs and natural-key upserts keep
-- the existing Numbers topic and its attempt history untouched.

insert into public.topics(id, education_level_code, subject_id, title, description, sort_order, published)
select '44444444-4444-4444-8444-444444444400', 'F1', s.id, 'Integers',
  'Topic 1.2: The four operations on integers in real-life situations.', 12, true
from public.subjects s
where s.code = 'MAT'
  and exists (select 1 from public.education_levels e where e.code = 'F1')
on conflict (education_level_code, subject_id, title) do update set
  description = excluded.description,
  sort_order = excluded.sort_order,
  published = excluded.published;

insert into public.lessons(id, topic_id, title, lesson_number, is_free, published)
select lesson.lesson_id, t.id, lesson.title, lesson.lesson_number, true, true
from public.topics t
join public.subjects s on s.id = t.subject_id and s.code = 'MAT'
cross join (values
  ('44444444-4444-4444-8444-444444444401'::uuid, 'Representing and Comparing Integers', 1),
  ('44444444-4444-4444-8444-444444444402'::uuid, 'Adding and Subtracting Integers', 2),
  ('44444444-4444-4444-8444-444444444403'::uuid, 'Multiplying and Dividing Integers', 3),
  ('44444444-4444-4444-8444-444444444404'::uuid, 'Using Integers in Real-Life Situations', 4)
) as lesson(lesson_id, title, lesson_number)
where t.education_level_code = 'F1' and t.title = 'Integers'
on conflict (topic_id, lesson_number) do update set
  title = excluded.title,
  is_free = excluded.is_free,
  published = excluded.published;

insert into public.lesson_content(lesson_id, notes_md, summary_md)
values
('44444444-4444-4444-8444-444444444401', $lesson1$
# Representing and comparing integers

## Introduction
Integers are positive whole numbers, negative whole numbers, and zero. They are useful when a quantity can be above or below a reference point, or when a balance can be a gain or a debt. In this lesson you will identify integers, place them on a number line, compare them, and interpret their signs in everyday situations.

## Learning objectives
By the end of the lesson, you should be able to:
- distinguish positive integers, negative integers, and zero;
- show and compare integers on a number line;
- explain what an integer represents in a simple context.

## Prerequisite knowledge
You should be able to read whole numbers, use zero, and compare numbers on a number line.

## What is an integer?
An integer has no fractional or decimal part. The integers are written as

`..., -3, -2, -1, 0, 1, 2, 3, ...`

Positive integers are greater than zero. Negative integers are less than zero. Zero is an integer, but it is neither positive nor negative. A fraction such as `1/2` and a decimal such as `2.5` are not integers.

The sign gives information about a value relative to a chosen zero. For example, a temperature of `-4 °C` is four degrees below zero. A bank balance of `+K30` means K30 above zero; a balance of `-K8` represents K8 below zero (an amount owed) in a simplified account example.

## The number line
On a horizontal number line, numbers increase as you move to the right and decrease as you move to the left. Zero is the reference point. Negative integers are to its left and positive integers are to its right.

To compare two integers, locate them on the number line. The one farther to the right is greater. For instance, `-2 > -5` because `-2` lies to the right of `-5`. A negative number closer to zero is greater than a negative number farther from zero.

### Worked example 1: Locate an integer
Show `-3` on a number line.
1. Mark zero as the reference point.
2. Move three equal steps to the left because the number is negative.
3. Label the point `-3`.
The point `-3` is three units left of zero.

### Worked example 2: Compare two negative integers
Which is greater, `-4` or `-1`?
1. Mark both points on the number line.
2. `-1` is to the right of `-4`.
Therefore, `-1 > -4`.

### Worked example 3: Interpret a temperature
At dawn the temperature is `-2 °C`. It is `5 °C` warmer at midday. What is the midday temperature?
Starting at `-2`, move 5 units to the right: `-2 + 5 = 3`.
The midday temperature is `3 °C`.

## Common mistakes
- Do not treat the minus sign as making every negative integer smaller in size than zero but also smaller than every other negative number. On the number line, `-2` is greater than `-6`.
- Zero is not positive or negative, even though it separates the two groups.
- The sign in a context depends on the chosen reference point. State what zero represents before interpreting a positive or negative value.

## Lesson summary
- Integers are positive whole numbers, negative whole numbers, and zero.
- Zero is neither positive nor negative.
- Negative integers lie left of zero; positive integers lie right of zero.
- The integer farther right on the number line is greater.
- A sign can represent a value above or below a stated reference point.
$lesson1$, $summary1$
Integers include positive whole numbers, negative whole numbers, and zero. Zero is neither positive nor negative. On a number line, values increase from left to right, so a negative integer closer to zero is greater than one farther from zero. Use the stated reference point to interpret a sign in context.
$summary1$),
('44444444-4444-4444-8444-444444444402', $lesson2$
# Adding and subtracting integers

## Introduction
Adding and subtracting integers can describe changes in temperature, money, or position. In this lesson you will find integer sums and differences, show the changes on a number line, and explain why subtracting a negative is equivalent to adding its positive opposite.

## Learning objectives
By the end of the lesson, you should be able to:
- add integers with the same or different signs;
- subtract integers by using the opposite of the number being subtracted;
- solve addition and subtraction situations involving integers.

## Prerequisite knowledge
You should be able to identify positive and negative integers, compare them, and move left or right on a number line.

## Adding integers
Think of addition as combining directed changes.
- If the integers have the same sign, add their distances from zero and keep that sign. For example, `(-4) + (-3) = -7`.
- If they have different signs, subtract the smaller magnitude from the larger magnitude, then keep the sign of the integer farther from zero. For example, `(-8) + 5 = -3`.
- Opposite integers sum to zero: `7 + (-7) = 0`.

### Worked example 1: Add integers with the same sign
Evaluate `(-6) + (-4)`.
1. Both integers are negative, so add their distances: `6 + 4 = 10`.
2. Keep the negative sign.
Answer: `-10`.

### Worked example 2: Add integers with different signs
Evaluate `9 + (-13)`.
1. Compare the distances from zero: `13` is greater than `9`.
2. Subtract: `13 - 9 = 4`.
3. Keep the sign of `-13`.
Answer: `-4`.

## Subtracting integers
Subtracting an integer is equivalent to adding its opposite:

`a - b = a + (-b)`

Change the operation to addition and change the sign of the number being subtracted. Keep the first number unchanged.

### Worked example 3: Subtract a negative integer
Evaluate `5 - (-7)`.
1. The opposite of `-7` is `+7`.
2. Rewrite: `5 - (-7) = 5 + 7`.
3. Add: `5 + 7 = 12`.
Answer: `12`.

### Worked example 4: Use subtraction in a context
A learner's account balance is `+K12`. The learner spends K18. Represent the new balance as an integer.
1. Spending K18 is a change of `-18`.
2. New balance: `12 + (-18) = -6`.
The balance is `-K6`, meaning K6 below zero in this simplified example.

## Common mistakes
- In `-8 + 5`, do not add 8 and 5 and keep a negative sign. The signs differ, so subtract the distances: `8 - 5 = 3`, then use the sign of `-8`.
- In `5 - (-7)`, change the sign of the number being subtracted only. The first number stays 5.
- `-3 - 4` is not `-3 + 4`; subtracting positive 4 moves four units left, giving `-7`.

## Lesson summary
- Same signs when adding: add distances and keep the sign.
- Different signs when adding: subtract distances and keep the sign of the number farther from zero.
- Opposites add to zero.
- To subtract an integer, add its opposite: `a - b = a + (-b)`.
- Check a result against the direction and size of the change.
$lesson2$, $summary2$
When adding integers with the same sign, add their distances from zero and keep the sign. With different signs, subtract the distances and keep the sign of the integer farther from zero. To subtract an integer, add its opposite: `a - b = a + (-b)`.
$summary2$),
('44444444-4444-4444-8444-444444444403', $lesson3$
# Multiplying and dividing integers

## Introduction
Multiplication and division with integers use sign rules. These rules describe repeated equal changes and equal sharing of signed quantities. In this lesson you will use the sign rules, calculate exact integer quotients, and recognize when division does not produce an integer.

## Learning objectives
By the end of the lesson, you should be able to:
- determine the sign of a product or exact quotient of integers;
- multiply and divide integers accurately;
- explain why division by zero is not allowed and why some integer divisions have non-integer results.

## Prerequisite knowledge
You should know multiplication facts, division facts, and how positive and negative integers are represented.

## Multiplication sign rules
- A positive integer times a positive integer gives a positive product.
- A negative integer times a positive integer gives a negative product.
- A positive integer times a negative integer gives a negative product.
- A negative integer times a negative integer gives a positive product.

In short: the product of two integers with the same sign is positive; with different signs it is negative. Multiplying by zero gives zero.

### Worked example 1: Multiply integers with different signs
Evaluate `(-7) × 3`.
1. The signs are different, so the product is negative.
2. Multiply the distances from zero: `7 × 3 = 21`.
Answer: `-21`.

### Worked example 2: Multiply two negative integers
Evaluate `(-4) × (-6)`.
1. The signs are the same, so the product is positive.
2. Multiply: `4 × 6 = 24`.
Answer: `24`.

## Division sign rules
For a non-zero divisor, the quotient of two integers with the same sign is positive. The quotient of two integers with different signs is negative. Divide their distances from zero.

Division of integers does not always give an integer. For example, `7 ÷ 2 = 3.5`, which is not an integer. In this lesson, an exact integer quotient is one with no remainder. Division by zero is undefined; no number multiplied by zero can give a non-zero dividend, and `0 ÷ 0` has no single defined answer.

### Worked example 3: Divide integers with different signs
Evaluate `-48 ÷ 6`.
1. The signs differ, so the quotient is negative.
2. Divide the distances: `48 ÷ 6 = 8`.
Answer: `-8`.

### Worked example 4: Divide two negative integers
Evaluate `-45 ÷ (-9)`.
1. The signs are the same, so the quotient is positive.
2. Divide: `45 ÷ 9 = 5`.
Answer: `5`.

## Common mistakes
- A pair of negative signs does not always mean the result is negative. In multiplication and division, two integers with the same sign give a positive result.
- Count negative factors when multiplying more than two integers: an odd number of negative factors gives a negative product; an even number gives a positive product.
- Do not assume every division of integers has an integer answer. Check for a remainder.
- Never divide by zero.

## Lesson summary
- Same signs give a positive product or quotient; different signs give a negative one.
- Multiply or divide the distances from zero, then apply the sign.
- Any integer multiplied by zero is zero.
- Division by zero is undefined; integer division may have a non-integer result.
$lesson3$, $summary3$
For multiplication and division, same signs give a positive result and different signs give a negative result. Calculate with the distances from zero, then apply the sign. Multiplication by zero gives zero. Division by zero is undefined, and an integer quotient is not guaranteed (for example, `7 ÷ 2 = 3.5`).
$summary3$),
('44444444-4444-4444-8444-444444444404', $lesson4$
# Using integers in real-life situations

## Introduction
Integers help describe quantities above and below a reference point, gains and losses, and changes in a score. In this lesson you will choose addition, subtraction, multiplication, or division to model a situation and explain what the answer means.

## Learning objectives
By the end of the lesson, you should be able to:
- represent a real-life quantity with a positive or negative integer;
- select and apply one of the four operations to a situation;
- state the answer with its meaning and units.

## Prerequisite knowledge
You should be able to represent integers and use the four integer operations from the earlier lessons.

## Choose a reference point
First decide what zero means. For elevation, zero can be sea level; for a bank balance, zero can be no money owed or available; for a score change, zero can be no change. Then use a positive sign for values above or gains from the reference and a negative sign for values below or losses from it.

### Worked example 1: Temperature change
At sunrise it is `-3 °C`. By noon the temperature rises by `8 °C`. Find the new temperature.
1. A rise of `8 °C` is `+8`.
2. Calculate `-3 + 8 = 5`.
The new temperature is `5 °C`.

### Worked example 2: Change in elevation
A hiker starts at `+6 m` relative to a reference level and descends `10 m`. Find the final position.
1. A descent of 10 m is a change of `-10 m`.
2. Calculate `6 + (-10) = -4`.
The hiker is at `-4 m`, four metres below the reference level.

### Worked example 3: Subtract points from a score
A team has 9 points and loses 14 points. Find its new score relative to zero.
1. Losing 14 points means subtract 14: `9 - 14`.
2. Rewrite as `9 + (-14) = -5`.
The new score is `-5` relative to zero.

### Worked example 4: Repeated score change
A team loses 3 points for each of 4 penalties. Find the total change in its score.
1. Each penalty changes the score by `-3` points.
2. Four equal changes are `4 × (-3) = -12`.
The total score change is `-12` points.

### Worked example 5: Sharing a debt equally
A group divides a debt of K28 equally among 4 members. Represent each member's share as an integer amount relative to zero.
1. The debt is `-K28`.
2. Share equally: `-28 ÷ 4 = -7`.
Each member's share is `-K7`.

## A reliable problem-solving routine
1. Name the reference point and the units.
2. Decide whether each quantity is positive or negative.
3. Choose the operation that matches the situation.
4. Calculate, then check the sign and size of the answer.
5. Write a sentence interpreting the result.

## Common mistakes
- A negative answer can be meaningful; do not change it to positive just because the context involves money or height.
- Do not confuse a negative quantity with a negative change. A balance of `-K5` that increases by K8 becomes `-5 + 8 = K3`.
- Keep units in the answer, and explain what the reference point is.

## Lesson summary
- Integers model values and changes on either side of a stated zero.
- Addition can represent a change; multiplication can represent repeated equal changes.
- Subtraction compares values; division can represent equal sharing when the result is defined.
- Interpret the sign and units of the answer in the original situation.
$lesson4$, $summary4$
Use positive and negative integers to represent changes around a reference value. Choose the operation, calculate with signs, and explain the result in its original context.
$summary4$)
on conflict (lesson_id) do update set
  notes_md = excluded.notes_md,
  summary_md = excluded.summary_md,
  updated_at = now();

-- Each lesson has ten multiple-choice items. Explanations for all four options
-- live with the private answer key and are returned only by the existing quiz RPCs.
insert into public.questions(id, lesson_id, question_number, prompt_md, option_a, option_b, option_c, option_d, published)
values
('44444444-4444-4444-8444-444444444101','44444444-4444-4444-8444-444444444401',1,'Which number is an integer?','-4','1/2','2.5','√3',true),
('44444444-4444-4444-8444-444444444102','44444444-4444-4444-8444-444444444401',2,'Which statement about zero is correct?','Zero is a positive integer.','Zero is a negative integer.','Zero is an integer, but neither positive nor negative.','Zero is not an integer.',true),
('44444444-4444-4444-8444-444444444103','44444444-4444-4444-8444-444444444401',3,'Arrange -3, 2, and 0 from least to greatest.','-3, 0, 2','0, -3, 2','2, 0, -3','-3, 2, 0',true),
('44444444-4444-4444-8444-444444444104','44444444-4444-4444-8444-444444444401',4,'A place is 12 m below sea level. Which integer represents its elevation relative to sea level?','12','-12','0','-1/2',true),
('44444444-4444-4444-8444-444444444105','44444444-4444-4444-8444-444444444401',5,'What is the opposite of -7?','-7','0','-14','7',true),
('44444444-4444-4444-8444-444444444106','44444444-4444-4444-8444-444444444401',6,'Which comparison is true?','-5 > -2','-5 = -2','-5 < -2','-5 > 0',true),
('44444444-4444-4444-8444-444444444107','44444444-4444-4444-8444-444444444401',7,'A balance is K20 below zero. How is it represented as an integer amount?','20','-20','0','-2',true),
('44444444-4444-4444-8444-444444444108','44444444-4444-4444-8444-444444444401',8,'Start at -2 on a number line and move 5 steps to the right. Where do you land?','-7','-3','2','3',true),
('44444444-4444-4444-8444-444444444109','44444444-4444-4444-8444-444444444401',9,'Which is the greatest of -1, -4, -7, and 0?','-7','-4','-1','0',true),
('44444444-4444-4444-8444-444444444110','44444444-4444-4444-8444-444444444401',10,'At dawn the temperature is -3 °C. Which statement correctly describes it?','It is 3 degrees above zero.','It is 3 degrees below zero.','It is 3 degrees warmer than 0 °C.','It is not an integer temperature.',true),
('44444444-4444-4444-8444-444444444111','44444444-4444-4444-8444-444444444402',1,'Evaluate -3 + 5.','-8','-2','2','8',true),
('44444444-4444-4444-8444-444444444112','44444444-4444-4444-8444-444444444402',2,'Evaluate -4 + (-6).','-10','-2','2','10',true),
('44444444-4444-4444-8444-444444444113','44444444-4444-4444-8444-444444444402',3,'Evaluate 8 + (-11).','19','3','-3','-19',true),
('44444444-4444-4444-8444-444444444114','44444444-4444-4444-8444-444444444402',4,'Evaluate -9 - 4.','-13','-5','5','13',true),
('44444444-4444-4444-8444-444444444115','44444444-4444-4444-8444-444444444402',5,'Evaluate 6 - (-2).','4','8','-8','-4',true),
('44444444-4444-4444-8444-444444444116','44444444-4444-4444-8444-444444444402',6,'Evaluate -3 - (-7).','-10','-4','4','10',true),
('44444444-4444-4444-8444-444444444117','44444444-4444-4444-8444-444444444402',7,'Evaluate 12 + (-12).','24','0','-24','1',true),
('44444444-4444-4444-8444-444444444118','44444444-4444-4444-8444-444444444402',8,'Evaluate -14 + 9.','-23','-5','5','23',true),
('44444444-4444-4444-8444-444444444119','44444444-4444-4444-8444-444444444402',9,'Evaluate 5 - 8.','13','3','-3','-13',true),
('44444444-4444-4444-8444-444444444120','44444444-4444-4444-8444-444444444402',10,'A lift is at floor -2 and rises 6 floors. Which floor does it reach?','-8','-4','4','8',true),
('44444444-4444-4444-8444-444444444121','44444444-4444-4444-8444-444444444403',1,'Evaluate (-3) × 4.','12','-12','-7','7',true),
('44444444-4444-4444-8444-444444444122','44444444-4444-4444-8444-444444444403',2,'Evaluate (-5) × (-2).','-10','10','-7','7',true),
('44444444-4444-4444-8444-444444444123','44444444-4444-4444-8444-444444444403',3,'Evaluate 24 ÷ (-6).','4','-4','-18','18',true),
('44444444-4444-4444-8444-444444444124','44444444-4444-4444-8444-444444444403',4,'Evaluate (-35) ÷ (-7).','-5','5','-28','28',true),
('44444444-4444-4444-8444-444444444125','44444444-4444-4444-8444-444444444403',5,'Evaluate (-9) × 0.','-9','9','0','Undefined',true),
('44444444-4444-4444-8444-444444444126','44444444-4444-4444-8444-444444444403',6,'Evaluate (-2) × (-3) × (-1).','6','-6','-5','5',true),
('44444444-4444-4444-8444-444444444127','44444444-4444-4444-8444-444444444403',7,'Evaluate (-48) ÷ 8.','6','-6','-40','40',true),
('44444444-4444-4444-8444-444444444128','44444444-4444-4444-8444-444444444403',8,'Which statement about 7 ÷ 2 is correct?','It equals the integer 3.','It equals the integer 4.','It equals 3.5, which is not an integer.','It is undefined because 2 is not zero.',true),
('44444444-4444-4444-8444-444444444129','44444444-4444-4444-8444-444444444403',9,'What is 0 ÷ 5?','0','5','-5','Undefined',true),
('44444444-4444-4444-8444-444444444130','44444444-4444-4444-8444-444444444403',10,'Which calculation is undefined?','0 × 6','6 ÷ 0','0 ÷ 6','(-6) ÷ 2',true),
('44444444-4444-4444-8444-444444444131','44444444-4444-4444-8444-444444444404',1,'At sunrise it is -3 °C. The temperature rises by 8 °C. What is the new temperature?','-11 °C','-5 °C','5 °C','11 °C',true),
('44444444-4444-4444-8444-444444444132','44444444-4444-4444-8444-444444444404',2,'A hiker is at +6 m and descends 10 m. What is the new position relative to the reference level?','+16 m','+4 m','-4 m','-16 m',true),
('44444444-4444-4444-8444-444444444133','44444444-4444-4444-8444-444444444404',3,'A team loses 3 points for each of 4 penalties. What is the total score change?','+12 points','-12 points','-7 points','+7 points',true),
('44444444-4444-4444-8444-444444444134','44444444-4444-4444-8444-444444444404',4,'A debt of K28 is shared equally by 4 people. What integer amount represents each share?','K7','-K7','-K24','K24',true),
('44444444-4444-4444-8444-444444444135','44444444-4444-4444-8444-444444444404',5,'An account has balance -K5, then increases by K8. What is the new balance?','-K13','-K3','K3','K13',true),
('44444444-4444-4444-8444-444444444136','44444444-4444-4444-8444-444444444404',6,'A location is 15 m below sea level. What integer represents its elevation relative to sea level?','15','-15','0','-1',true),
('44444444-4444-4444-8444-444444444137','44444444-4444-4444-8444-444444444404',7,'A team has 9 points and loses 14 points. What is its new score relative to zero?','+23 points','+5 points','-5 points','-23 points',true),
('44444444-4444-4444-8444-444444444138','44444444-4444-4444-8444-444444444404',8,'A bank balance is -K36 and changes by +K12. What is the new balance?','-K48','-K24','K24','K48',true),
('44444444-4444-4444-8444-444444444139','44444444-4444-4444-8444-444444444404',9,'A temperature changes by -2 °C each hour for 3 hours. What is the total change?','+6 °C','-6 °C','-5 °C','+5 °C',true),
('44444444-4444-4444-8444-444444444140','44444444-4444-4444-8444-444444444404',10,'An account is -K42. The amount is divided equally among 6 repayments. What integer change in debt does each repayment represent?','-K7','K7','-K36','K36',true)
on conflict (lesson_id, question_number) do update set
  prompt_md = excluded.prompt_md,
  option_a = excluded.option_a,
  option_b = excluded.option_b,
  option_c = excluded.option_c,
  option_d = excluded.option_d,
  published = excluded.published;

insert into private.question_answer_keys(question_id, correct_option, worked_solution_md)
values
('44444444-4444-4444-8444-444444444101','A','Correct: A. -4 is a whole number with a negative sign. B is a fraction, C has a decimal part, and D is irrational rather than an integer.'),
('44444444-4444-4444-8444-444444444102','C','Correct: C. Zero is an integer and is neither positive nor negative. A and B incorrectly assign it a sign; D incorrectly excludes it from the integers.'),
('44444444-4444-4444-8444-444444444103','A','Correct: A. Negative numbers come before zero, and positive numbers come after zero, so -3, 0, 2 is increasing. B puts zero before -3; C reverses the order; D places 2 before 0.'),
('44444444-4444-4444-8444-444444444104','B','Correct: B. Below sea level is represented by a negative value, so the elevation is -12 m. A is above sea level; C is sea level; D is not the stated whole-metre elevation.'),
('44444444-4444-4444-8444-444444444105','D','Correct: D. The opposite is the same distance on the other side of zero, so the opposite of -7 is 7. A repeats the original; B is zero; C doubles the magnitude with the wrong sign.'),
('44444444-4444-4444-8444-444444444106','C','Correct: C. -5 lies left of -2, so -5 is less. A reverses the comparison; B claims unequal numbers are equal; D is false because every negative integer is below zero.'),
('44444444-4444-4444-8444-444444444107','B','Correct: B. K20 below zero is -20. A represents K20 above zero; C means exactly zero; D changes the magnitude.'),
('44444444-4444-4444-8444-444444444108','D','Correct: D. Moving right 5 steps from -2 gives -1, 0, 1, 2, 3. A moves left; B moves only one step left; C is one step short.'),
('44444444-4444-4444-8444-444444444109','D','Correct: D. Zero is to the right of all the listed negative integers. A, B, and C are each less than zero.'),
('44444444-4444-4444-8444-444444444110','B','Correct: B. -3 °C is 3 degrees below zero. A and C say above or warmer, which would be +3 °C; D is incorrect because -3 is an integer.'),
('44444444-4444-4444-8444-444444444111','C','Correct: C. From -3, move 5 units right: -3 + 5 = 2. A adds magnitudes but keeps the wrong sign; B moves only one unit; D ignores the negative starting point.'),
('44444444-4444-4444-8444-444444444112','A','Correct: A. Add the distances 4 + 6 and keep the negative sign: -10. B subtracts distances; C and D use a positive result despite both addends being negative.'),
('44444444-4444-4444-8444-444444444113','C','Correct: C. The distances differ by 11 - 8 = 3 and the farther value is negative, giving -3. A adds magnitudes; B omits the sign; D adds magnitudes and uses a negative sign.'),
('44444444-4444-4444-8444-444444444114','A','Correct: A. Starting at -9 and subtracting 4 moves 4 more units left: -13. B subtracts magnitudes incorrectly; C and D have the wrong sign or direction.'),
('44444444-4444-4444-8444-444444444115','B','Correct: B. 6 - (-2) = 6 + 2 = 8. A subtracts 2; C and D make the result negative even though 6 + 2 is positive.'),
('44444444-4444-4444-8444-444444444116','C','Correct: C. -3 - (-7) = -3 + 7 = 4. A adds the magnitudes with a negative sign; B subtracts 7 from 3; D adds magnitudes and uses a positive sign.'),
('44444444-4444-4444-8444-444444444117','B','Correct: B. 12 and -12 are opposites and sum to zero. A adds magnitudes; C is the incorrect negative sum; D is unrelated.'),
('44444444-4444-4444-8444-444444444118','B','Correct: B. 14 - 9 = 5 and -14 has the greater distance from zero, so the result is -5. A adds magnitudes; C has the wrong sign; D is the positive magnitude sum.'),
('44444444-4444-4444-8444-444444444119','C','Correct: C. 5 - 8 = 5 + (-8) = -3. A adds the numbers; B subtracts in reverse order; D gives the magnitude with the wrong sign.'),
('44444444-4444-4444-8444-444444444120','C','Correct: C. Starting at -2 and rising 6 floors gives -2 + 6 = 4. A subtracts 6; B stops before crossing zero; D adds the magnitudes.'),
('44444444-4444-4444-8444-444444444121','B','Correct: B. Different signs give a negative product, and 3 × 4 = 12. A ignores the sign; C subtracts the magnitudes; D has the wrong magnitude.'),
('44444444-4444-4444-8444-444444444122','B','Correct: B. Same signs give a positive product, and 5 × 2 = 10. A gives the wrong sign; C subtracts; D has the wrong magnitude.'),
('44444444-4444-4444-8444-444444444123','B','Correct: B. The signs differ, so the quotient is negative; 24 ÷ 6 = 4. A ignores the sign; C and D subtract or add instead of divide.'),
('44444444-4444-4444-8444-444444444124','B','Correct: B. Same signs give a positive quotient, and 35 ÷ 7 = 5. A gives the wrong sign; C and D use subtraction or addition.'),
('44444444-4444-4444-8444-444444444125','C','Correct: C. Any integer multiplied by zero gives zero. A repeats the factor; B changes its sign; D is wrong because this is multiplication, not division by zero.'),
('44444444-4444-4444-8444-444444444126','B','Correct: B. There are three negative factors, an odd number, so the product is negative; 2 × 3 × 1 = 6. A has the wrong sign; C and D add or subtract the factors.'),
('44444444-4444-4444-8444-444444444127','B','Correct: B. Different signs give a negative quotient and 48 ÷ 8 = 6. A ignores the sign; C and D subtract or add.'),
('44444444-4444-4444-8444-444444444128','C','Correct: C. 7 ÷ 2 = 3.5, which is not an integer. A and B incorrectly round a quotient; D is wrong because the divisor is 2, not zero.'),
('44444444-4444-4444-8444-444444444129','A','Correct: A. Zero divided by a non-zero number is zero because 0 = 5 × 0. B and C use the divisor or its opposite; D is wrong because the divisor is not zero.'),
('44444444-4444-4444-8444-444444444130','B','Correct: B. Division by zero is undefined. A is multiplication by zero; C divides zero by a non-zero number; D is a defined quotient.'),
('44444444-4444-4444-8444-444444444131','C','Correct: C. -3 + 8 = 5 °C. A subtracts 8 from -3; B moves in the wrong direction by 2; D adds magnitudes without accounting for the starting value.'),
('44444444-4444-4444-8444-444444444132','C','Correct: C. A descent changes the position by -10, so 6 + (-10) = -4 m. A adds magnitudes; B subtracts magnitudes without crossing zero; D moves too far below the reference.'),
('44444444-4444-4444-8444-444444444133','B','Correct: B. Four changes of -3 give 4 × (-3) = -12 points. A drops the negative sign; C multiplies incorrectly; D adds the factors.'),
('44444444-4444-4444-8444-444444444134','B','Correct: B. A debt is negative, and -28 ÷ 4 = -7, so each share is -K7. A loses the debt sign; C and D use subtraction or the wrong amount.'),
('44444444-4444-4444-8444-444444444135','C','Correct: C. -5 + 8 = 3, so the new balance is K3. A adds magnitudes with a negative sign; B subtracts in the wrong direction; D adds magnitudes.'),
('44444444-4444-4444-8444-444444444136','B','Correct: B. Below sea level is negative, so the elevation is -15. A is above sea level; C is sea level; D gives the wrong distance.'),
('44444444-4444-4444-8444-444444444137','C','Correct: C. 9 - 14 = 9 + (-14) = -5 points. A adds magnitudes; B subtracts in reverse order; D gives the magnitude with a negative sign but the wrong size.'),
('44444444-4444-4444-8444-444444444138','B','Correct: B. -36 + 12 = -24, so the balance remains K24 below zero. A makes the balance more negative; C reverses the sign; D adds magnitudes.'),
('44444444-4444-4444-8444-444444444139','B','Correct: B. Three changes of -2 give 3 × (-2) = -6 °C. A drops the negative sign; C adds the magnitudes incorrectly; D uses the wrong sign and magnitude.'),
('44444444-4444-4444-8444-444444444140','B','Correct: B. -42 ÷ 6 = -7, so each repayment represents a reduction in debt of K7, a positive change of +K7 to the balance. A confuses the debt share with the balance change; C and D use the wrong operation or amount.')
on conflict (question_id) do update set
  correct_option = excluded.correct_option,
  worked_solution_md = excluded.worked_solution_md;

-- Remove only the seeded Fractions sample rows with no learner or quiz history.
-- Any referenced lesson (including its content, questions, keys, and history)
-- is preserved so active or completed attempts remain reviewable.
-- Retain all sample rows and references, including legacy public.attempts.
update public.topics set published=false where title='[SAMPLE] Fractions';
update public.lessons l set published=false from public.topics t where t.id=l.topic_id and t.title='[SAMPLE] Fractions';
update public.questions q set published=false from public.lessons l join public.topics t on t.id=l.topic_id
where q.lesson_id=l.id and t.title='[SAMPLE] Fractions';
