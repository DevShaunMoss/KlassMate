-- Import the existing Numbers draft only when no Numbers topic exists.
-- Never unpublish or overwrite a live catalogue's Numbers lesson.
do $draft$ begin
if not exists(select 1 from public.topics t join public.subjects s on s.id=t.subject_id where t.education_level_code='F1' and s.code='MAT' and t.title='Numbers') then
-- Development-only Form 1 Mathematics curriculum for local validation.
-- Conflicts intentionally do nothing so rerunning this seed does not overwrite
-- existing sample edits or unrelated curated content.
insert into public.education_levels(code,name,sort_order) values
('G4','Grade 4',1),('G5','Grade 5',2),('G6','Grade 6',3),('F1','Form 1',4),('F2','Form 2',5),('F3','Form 3',6),('F4','Form 4',7)
on conflict(code) do nothing;
insert into public.subjects(id,code,title) values
('11111111-1111-4111-8111-111111111110','MAT','[SAMPLE] Mathematics')
on conflict(id) do nothing;
-- BEGIN FORM 1 MATHEMATICS TOPIC 1.1 NUMBERS (UNPUBLISHED CURRICULUM DRAFT)
-- Curated from the approved KlassMate Form 1 Mathematics Topic 1.1 Numbers draft,
-- based on the Zambia Ministry of Education Mathematics I Syllabus, Ordinary Level
-- Secondary Education, Forms 1–4 (2024).
-- Stable topic/lesson/question ordering and natural-key upserts make reruns update
-- this curriculum without creating duplicates. Publication remains explicitly off.
insert into public.topics(id,education_level_code,subject_id,title,description,sort_order,published)
select '33333333-3333-4333-8333-333333333301','F1',s.id,'Numbers','Topic 1.1: Numbers',11,false
from public.subjects s where s.code='MAT'
on conflict (education_level_code,subject_id,title) do update set
  description=excluded.description, sort_order=excluded.sort_order, published=false;

insert into public.lessons(id,topic_id,title,lesson_number,is_free,published)
select '33333333-3333-4333-8333-333333333302',t.id,'Numbers',1,true,false
from public.topics t join public.subjects s on s.id=t.subject_id
where t.education_level_code='F1' and s.code='MAT' and t.title='Numbers'
on conflict (topic_id,lesson_number) do update set
  title=excluded.title, is_free=excluded.is_free, published=false;

insert into public.lesson_content(lesson_id,notes_md,summary_md)
select l.id,
$notes$
# Learning goals
By the end of this topic, you should be able to:
- identify and classify common types of numbers;
- explain factors, multiples, prime numbers and composite numbers;
- find the highest common factor (HCF) and lowest common multiple (LCM);
- recognise and continue simple number patterns;
- solve calculations involving combined operations on real numbers; and
- apply these ideas to everyday situations.

# How to study
Read each explanation, follow the worked examples, then attempt the practice questions before checking the solutions. If a step is unclear, return to the worked example and identify exactly where your reasoning changed.

# 1. Understanding and classifying numbers
Numbers help us count, measure, compare and describe quantities. Different numbers have different properties. Classifying numbers means placing them into groups according to those properties.

## 1.1 Natural numbers
Natural numbers are the counting numbers: 1, 2, 3, 4, 5, … They are used when counting objects.

### Example
There are 6 learners in a group. The number 6 is a natural number.

## 1.2 Whole numbers
Whole numbers are 0 and all the natural numbers: 0, 1, 2, 3, 4, … The key difference in this lesson is that whole numbers include zero.

### Example
A box containing no books has 0 books. Zero is a whole number, but it is not included in the positive counting numbers as defined above.

## 1.3 Integers
Integers are whole numbers, their negative opposites, and zero. They include … −3, −2, −1, 0, 1, 2, 3, … Integers do not include fractions or decimals such as ½ or 2.5.

### Example
A temperature of 4°C is represented by +4. A temperature of 4 degrees below zero is represented by −4. Both are integers.

## 1.4 Even and odd numbers
An even number is an integer divisible by 2 with no remainder. Examples: 0, 2, 4, 6, 8, 10. An odd number is an integer that is not divisible by 2 with no remainder. Examples: 1, 3, 5, 7, 9, 11.

### Worked example
Classify 18 and 21 as even or odd.
18 ÷ 2 = 9, with no remainder. Therefore, 18 is even.
21 ÷ 2 = 10 remainder 1. Therefore, 21 is odd.

## 1.5 Prime and composite numbers
A factor is a whole number that divides another number exactly. A prime number is a whole number greater than 1 with exactly two positive factors: 1 and itself. Examples include 2, 3, 5, 7, 11 and 13.

A composite number is a whole number greater than 1 with more than two positive factors. Examples include 4, 6, 8, 9, 10 and 12. The number 1 is neither prime nor composite. The number 2 is the only even prime number.

### Worked example: Is 15 prime or composite?
The positive factors of 15 are 1, 3, 5 and 15.
It has more than two positive factors, so 15 is composite.

## 1.6 Rational numbers
A rational number is any number that can be written as a fraction a/b, where a and b are integers and b is not zero. This includes integers, common fractions and terminating or recurring decimals.

### Examples
3 = 3/1, so 3 is rational.
0.75 = 75/100 = 3/4, so 0.75 is rational.
0.333… = 1/3, so this recurring decimal is rational.
−5 = −5/1, so −5 is rational.

## 1.7 Irrational numbers
An irrational number cannot be written as a fraction of two integers. Its decimal expansion continues without ending and does not repeat in a fixed pattern. Examples include √2 and π.

Do not confuse a long decimal with an irrational number. For example, 0.125 is terminating and equals 1/8, so it is rational.

## 1.8 Real numbers
The real numbers consist of all rational and irrational numbers. They include the numbers used on the ordinary number line.

A useful relationship is: natural numbers are contained in whole numbers; whole numbers are contained in integers; integers are contained in rational numbers; and rational and irrational numbers together make up the real numbers.

The examples below retain the document's number classifications and reasons:
- 7 — Natural, whole, integer, rational, real — 7 = 7/1
- 0 — Whole, integer, rational, real — 0 = 0/1
- −4 — Integer, rational, real — −4 = −4/1
- 3/5 — Rational, real — Already a ratio of integers
- √3 — Irrational, real — Cannot be written as a ratio of integers
- 9 — Natural, whole, integer, rational, real — 9 = 9/1; also composite

# 2. Factors and multiples
## 2.1 Factors
A factor of a number divides that number exactly, leaving no remainder. To find the factors of a number, list the whole-number pairs that multiply to give that number.

### Worked example: Find all factors of 18.
1 × 18 = 18
2 × 9 = 18
3 × 6 = 18
Therefore, the factors of 18 are 1, 2, 3, 6, 9 and 18.

## 2.2 Multiples
A multiple of a number is the result of multiplying that number by a whole number. Multiples of 4 are 4, 8, 12, 16, 20, 24, …

### Worked example: List the first five positive multiples of 6.
6 × 1 = 6
6 × 2 = 12
6 × 3 = 18
6 × 4 = 24
6 × 5 = 30
The first five positive multiples are 6, 12, 18, 24 and 30.

## 2.3 Factors compared with multiples
Factors for 12: 1, 2, 3, 4, 6, 12. Multiples for 12: 12, 24, 36, 48, 60, …
A number has a limited number of positive factors, but it has infinitely many positive multiples.

# 3. Highest common factor (HCF)
The highest common factor of two or more numbers is the greatest factor that they share.

## Method 1: Listing factors
Find the HCF of 18 and 24.
Factors of 18: 1, 2, 3, 6, 9, 18.
Factors of 24: 1, 2, 3, 4, 6, 8, 12, 24.
Common factors: 1, 2, 3, 6.
The greatest common factor is 6. Therefore, HCF(18, 24) = 6.

## Prime factorisation method
Prime factorisation expresses a number as a product of prime numbers.

### Worked example: Find the HCF of 24 and 36.
24 = 2 × 2 × 2 × 3 = 2³ × 3
36 = 2 × 2 × 3 × 3 = 2² × 3²
Choose the prime factors common to both numbers, using the smaller power of each: 2² × 3.
HCF = 4 × 3 = 12.

## When is HCF useful?
HCF is useful when dividing quantities into the largest possible equal groups without leftovers.

### Real-life application
A teacher has 24 pencils and 36 pens. She wants to make identical packs, using all the items, with the same number of pencils and the same number of pens in every pack. The greatest possible number of packs is HCF(24, 36) = 12.
Each pack contains 24 ÷ 12 = 2 pencils and 36 ÷ 12 = 3 pens.

# 4. Lowest common multiple (LCM)
The lowest common multiple of two or more numbers is the smallest positive number that is a multiple of each of them.

## Method 1: Listing multiples
Find the LCM of 4 and 6.
Multiples of 4: 4, 8, 12, 16, 20, …
Multiples of 6: 6, 12, 18, 24, …
The first positive multiple they share is 12. Therefore, LCM(4, 6) = 12.

## Prime factorisation method
### Worked example: Find the LCM of 12 and 18.
12 = 2² × 3
18 = 2 × 3²
Choose every prime factor that appears, using the greater power: 2² × 3².
LCM = 4 × 9 = 36.

## When is LCM useful?
LCM is useful when events repeat at different intervals and you need to find when they will happen together again.

### Real-life application
One school bell rings every 4 minutes during a practice activity. Another signal sounds every 6 minutes. If they sound together now, after how many minutes will they next sound together?
The answer is LCM(4, 6) = 12. They will next sound together after 12 minutes.

# 5. Number patterns
A number pattern is a sequence of numbers that follows a rule. To continue a pattern, identify the rule and apply it consistently.

## 5.1 Adding or subtracting the same amount
### Worked example
Sequence: 5, 8, 11, 14, …
Each term increases by 3. The rule is “add 3”.
The next two terms are 17 and 20.

## 5.2 Multiplying or dividing by the same amount
### Worked example
Sequence: 3, 6, 12, 24, …
Each term is multiplied by 2.
The next two terms are 48 and 96.

## 5.3 Finding a missing term
### Worked example
Sequence: 4, 9, 14, __, 24.
The difference between consecutive terms is 5.
The missing term is 19 because 14 + 5 = 19.

Some patterns use a rule that changes. Check more than one pair of terms before deciding on the rule. A pattern should explain every term, not just the first two.

# 6. Combined operations on real numbers
Combined operations are calculations that use more than one operation, such as addition, subtraction, multiplication and division. To get the correct answer, follow the order of operations.

## 6.1 Order of operations
Brackets first.
Powers and roots next, where they appear.
Multiplication and division, working from left to right.
Addition and subtraction, working from left to right.
Multiplication does not automatically come before division, and addition does not automatically come before subtraction. Operations at the same level are completed from left to right.

### Worked example 1
Evaluate 8 + 3 × 4.
Multiply first: 3 × 4 = 12.
Then add: 8 + 12 = 20.
Answer: 20.

### Worked example 2
Evaluate (8 + 3) × 4.
Brackets first: 8 + 3 = 11.
Then multiply: 11 × 4 = 44.
Answer: 44. Notice how brackets change the result.

### Worked example 3
Evaluate 36 ÷ 6 × 2.
Division and multiplication have equal priority, so work from left to right.
36 ÷ 6 = 6, then 6 × 2 = 12.
Answer: 12.

## 6.2 Calculations with fractions and decimals
Fractions and terminating or recurring decimals are rational real numbers. Use the same order of operations, taking care with fraction and decimal calculations.

### Worked example: Evaluate 1/2 + 0.25 × 4.
Multiply first: 0.25 × 4 = 1.
Then add: 1/2 + 1 = 1.5.
Answer: 1.5.

## 6.3 Applying combined operations in everyday situations
### Worked example: Shopping
A learner buys 3 exercise books at K12 each and 2 pens at K5 each. The learner pays with K50. How much change should be received?
Cost of books = 3 × 12 = K36.
Cost of pens = 2 × 5 = K10.
Total cost = 36 + 10 = K46.
Change = 50 − 46 = K4.

### Worked example: Sharing a cost
Four friends share the cost of 3 identical snacks costing K8 each and a drink costing K12. How much does each friend pay?
Total cost = (3 × 8) + 12 = 24 + 12 = K36.
Each friend pays 36 ÷ 4 = K9.

$notes$,
$summary$
- Natural numbers are counting numbers; whole numbers include zero.
- Integers include negative whole numbers, zero and positive whole numbers.
- Prime numbers have exactly two positive factors; composite numbers have more than two.
- Rational numbers can be written as a fraction of integers with a non-zero denominator. Irrational numbers cannot.
- Real numbers include both rational and irrational numbers.
- Factors divide a number exactly; multiples are obtained by multiplying a number by whole numbers.
- HCF is the greatest factor shared by numbers; LCM is the smallest positive multiple shared by numbers.
- A number pattern follows a rule.
- For combined operations, follow the order of operations and work left to right when operations have equal priority.

# 8. Practice questions
Attempt these questions without looking at the answer key. Show your working for calculation questions.
$summary$
from public.lessons l
join public.topics t on t.id=l.topic_id
join public.subjects s on s.id=t.subject_id
where t.education_level_code='F1' and s.code='MAT' and t.title='Numbers' and l.lesson_number=1
on conflict (lesson_id) do update set
  notes_md=excluded.notes_md, summary_md=excluded.summary_md, updated_at=now();

with target_lesson as (
  select l.id from public.lessons l
  join public.topics t on t.id=l.topic_id join public.subjects s on s.id=t.subject_id
  where t.education_level_code='F1' and s.code='MAT' and t.title='Numbers' and l.lesson_number=1
), question_data(id,question_number,prompt_md,option_a,option_b,option_c,option_d) as (values
('33333333-3333-4333-8333-333333333401'::uuid,1,$q$Classify 0 as natural, whole, integer, rational or irrational.$q$,$a$Natural, whole and integer$a$,$b$Whole and integer only$b$,$c$Whole, integer and rational$c$,$d$Irrational$d$),
('33333333-3333-4333-8333-333333333402'::uuid,2,$q$State whether each number is even or odd: (a) 34  (b) 57.$q$,$a$(a) even; (b) even$a$,$b$(a) even; (b) odd$b$,$c$(a) odd; (b) even$c$,$d$(a) odd; (b) odd$d$),
('33333333-3333-4333-8333-333333333403'::uuid,3,$q$Is 29 prime or composite? Give a reason.$q$,$a$Composite; its only positive factors are 1 and 29.$a$,$b$Prime; its positive factors are 1, 2 and 29.$b$,$c$Prime; its only positive factors are 1 and 29.$c$,$d$Composite; it has exactly two positive factors.$d$),
('33333333-3333-4333-8333-333333333404'::uuid,4,$q$List all the positive factors of 20.$q$,$a$1, 2, 4, 5, 10 and 20$a$,$b$1, 2, 5, 10 and 20$b$,$c$1, 2, 4, 5 and 20$c$,$d$1, 4, 5 and 20$d$),
('33333333-3333-4333-8333-333333333405'::uuid,5,$q$Write the first five positive multiples of 7.$q$,$a$7, 14, 21, 28 and 42$a$,$b$7, 14, 21, 35 and 42$b$,$c$14, 21, 28, 35 and 42$c$,$d$7, 14, 21, 28 and 35$d$),
('33333333-3333-4333-8333-333333333406'::uuid,6,$q$Find the HCF of 16 and 24 by listing their factors.$q$,$a$4$a$,$b$8$b$,$c$6$c$,$d$12$d$),
('33333333-3333-4333-8333-333333333407'::uuid,7,$q$Find the LCM of 8 and 12 by listing multiples.$q$,$a$12$a$,$b$20$b$,$c$24$c$,$d$48$d$),
('33333333-3333-4333-8333-333333333408'::uuid,8,$q$Find the HCF of 30 and 45 using prime factorisation.$q$,$a$15$a$,$b$10$b$,$c$5$c$,$d$75$d$),
('33333333-3333-4333-8333-333333333409'::uuid,9,$q$Find the LCM of 12 and 20 using prime factorisation.$q$,$a$30$a$,$b$60$b$,$c$120$c$,$d$240$d$),
('33333333-3333-4333-8333-333333333410'::uuid,10,$q$Continue the pattern: 6, 10, 14, 18, __, __.$q$,$a$20, 24$a$,$b$22, 24$b$,$c$22, 26$c$,$d$22, 28$d$),
('33333333-3333-4333-8333-333333333411'::uuid,11,$q$Continue the pattern: 2, 6, 18, 54, __.$q$,$a$108$a$,$b$81$b$,$c$216$c$,$d$162$d$),
('33333333-3333-4333-8333-333333333412'::uuid,12,$q$Classify each as rational or irrational: (a) 0.4  (b) √5  (c) −7  (d) π.$q$,$a$Rational; rational; irrational; irrational$a$,$b$Rational; irrational; irrational; rational$b$,$c$Irrational; irrational; rational; rational$c$,$d$Rational; irrational; rational; irrational$d$),
('33333333-3333-4333-8333-333333333413'::uuid,13,$q$Evaluate: 7 + 5 × 3.$q$,$a$22$a$,$b$36$b$,$c$15$c$,$d$12$d$),
('33333333-3333-4333-8333-333333333414'::uuid,14,$q$Evaluate: (7 + 5) × 3 − 8.$q$,$a$20$a$,$b$28$b$,$c$36$c$,$d$44$d$),
('33333333-3333-4333-8333-333333333415'::uuid,15,$q$Evaluate: 48 ÷ 6 × 2 + 3.$q$,$a$7$a$,$b$16$b$,$c$19$c$,$d$40$d$),
('33333333-3333-4333-8333-333333333416'::uuid,16,$q$A shop sells 4 notebooks at K9 each and 3 pens at K4 each. Calculate the total cost.$q$,$a$K36$a$,$b$K40$b$,$c$K60$c$,$d$K48$d$),
('33333333-3333-4333-8333-333333333417'::uuid,17,$q$Two lights flash at intervals of 5 seconds and 8 seconds. If they flash together now, after how many seconds will they next flash together?$q$,$a$40 seconds$a$,$b$13 seconds$b$,$c$24 seconds$c$,$d$80 seconds$d$),
('33333333-3333-4333-8333-333333333418'::uuid,18,$q$A club has 28 boys and 42 girls. It wants to form the greatest possible number of identical groups, with no learners left out. How many groups can be formed, and how many boys and girls will be in each group?$q$,$a$7 groups, 4 boys and 6 girls in each group$a$,$b$14 groups, 2 boys and 3 girls in each group$b$,$c$14 groups, 3 boys and 2 girls in each group$c$,$d$21 groups, 1 boy and 2 girls in each group$d$)
)
insert into public.questions as existing_question(id,lesson_id,question_number,prompt_md,option_a,option_b,option_c,option_d,published)
select q.id,t.id,q.question_number,q.prompt_md,q.option_a,q.option_b,q.option_c,q.option_d,false
from question_data q cross join target_lesson t
on conflict (lesson_id,question_number) do update set
  prompt_md=excluded.prompt_md, option_a=excluded.option_a, option_b=excluded.option_b,
  option_c=excluded.option_c, option_d=excluded.option_d, published=false
where not exists (
  select 1 from public.quiz_attempt_questions aq where aq.question_id=existing_question.id
);

with target_lesson as (
  select l.id from public.lessons l
  join public.topics t on t.id=l.topic_id join public.subjects s on s.id=t.subject_id
  where t.education_level_code='F1' and s.code='MAT' and t.title='Numbers' and l.lesson_number=1
), answer_data(question_number,correct_option,worked_solution_md) as (values
(1,'C',$solution$0 is whole, integer, rational and real. Under the definition used in this lesson, natural numbers start at 1, so 0 is not natural.$solution$),
(2,'B',$solution$(a) 34 is even because 34 ÷ 2 = 17. (b) 57 is odd because division by 2 leaves a remainder of 1.$solution$),
(3,'C',$solution$29 is prime. Its only positive factors are 1 and 29.$solution$),
(4,'A',$solution$1, 2, 4, 5, 10 and 20.$solution$),
(5,'D',$solution$7, 14, 21, 28 and 35.$solution$),
(6,'B',$solution$Factors of 16: 1, 2, 4, 8, 16. Factors of 24: 1, 2, 3, 4, 6, 8, 12, 24. HCF = 8.$solution$),
(7,'C',$solution$Multiples of 8: 8, 16, 24, 32, … Multiples of 12: 12, 24, 36, … LCM = 24.$solution$),
(8,'A',$solution$30 = 2 × 3 × 5; 45 = 3² × 5. HCF = 3 × 5 = 15.$solution$),
(9,'B',$solution$12 = 2² × 3; 20 = 2² × 5. LCM = 2² × 3 × 5 = 60.$solution$),
(10,'C',$solution$22, 26. The rule is add 4.$solution$),
(11,'D',$solution$162. The rule is multiply by 3.$solution$),
(12,'D',$solution$(a) Rational: 0.4 = 2/5. (b) Irrational: √5. (c) Rational: −7 = −7/1. (d) Irrational: π.$solution$),
(13,'A',$solution$5 × 3 = 15, then 7 + 15 = 22.$solution$),
(14,'B',$solution$Brackets: 7 + 5 = 12. Then 12 × 3 − 8 = 36 − 8 = 28.$solution$),
(15,'C',$solution$Work left to right for division and multiplication: 48 ÷ 6 = 8; 8 × 2 = 16; 16 + 3 = 19.$solution$),
(16,'D',$solution$4 × 9 = K36 for notebooks; 3 × 4 = K12 for pens. Total = K48.$solution$),
(17,'A',$solution$LCM(5, 8) = 40. They next flash together after 40 seconds.$solution$),
(18,'B',$solution$HCF(28, 42) = 14 groups. Each group has 28 ÷ 14 = 2 boys and 42 ÷ 14 = 3 girls.$solution$)
)
insert into private.question_answer_keys as existing_key(question_id,correct_option,worked_solution_md)
select q.id,a.correct_option,a.worked_solution_md from answer_data a
cross join target_lesson t join public.questions q on q.lesson_id=t.id and q.question_number=a.question_number
on conflict (question_id) do update set
  correct_option=excluded.correct_option, worked_solution_md=excluded.worked_solution_md
where not exists (
  select 1 from public.quiz_attempt_questions aq where aq.question_id=existing_key.question_id
);
-- END FORM 1 MATHEMATICS TOPIC 1.1 NUMBERS (UNPUBLISHED CURRICULUM DRAFT)

end if;
end $draft$;
