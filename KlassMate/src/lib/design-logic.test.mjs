import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPractice, fullAttemptRoot, groupPractice, lessonParts, restoredQuizIndex, subjectsFromTopics } from './design-logic.ts';
import { getAssessmentSummary, latestFullQuizResults } from './learner-logic.ts';
import { defaultPreferences, parsePreferences, preferenceKey, readingSizes, validateDisplayName } from './preferences.ts';
import { subscriptionPresentation } from './subscription-logic.ts';
const attempt = (id, score, total, parent = null, date = '2026-12-24T10:00:00Z') => ({ id, user_id: 'one', lesson_id: 'lesson', topic_id: 'topic', subject_id: 'bio', status: 'completed', is_retry: !!parent, retry_of_attempt_id: parent, score, total_questions: total, completed_at: date });
const review = (n, correct = false) => ({ questionId: `q${n}`, questionNumber: n, isCorrect: correct, selectedOption: correct ? 'B' : 'A', correctOption: 'B', learningObjective: `Skill ${n}` });
const topics = [{ id: 'topic', subjectId: 'bio', subjectTitle: 'Biology', lessons: [{ id: 'lesson', title: 'Bean seedlings' }] }];
test('2/4 full result and 2/2 retry retain baseline, deduplicate and correct only original misses', () => {
 const full = { attempt: attempt('full', 2, 4), reviews: [review(1, true), review(2), review(3, true), review(4)] };
 const retry = { attempt: attempt('retry', 2, 2, 'full', '2026-12-24T11:00:00Z'), reviews: [review(2, true), review(4, true)] };
 const result = buildPractice([full, retry], topics);
 assert.deepEqual(result.map(i => [i.original.questionNumber, i.corrected, i.original.selectedOption, i.latest.selectedOption]), [[2,true,'A','B'],[4,true,'A','B']]);
 assert.equal(getAssessmentSummary(latestFullQuizResults([full.attempt, retry.attempt])).percent, 50);
 assert.equal(groupPractice(result, false).length, 0);
 assert.equal(groupPractice(result, true)[0].length, 2);
});
test('single question retry, later wrong retry, ancestry and a new full baseline', () => {
 const full = { attempt: attempt('full', 2, 4), reviews: [review(1,true),review(2),review(3,true),review(4)] };
 const one = { attempt: attempt('one', 1, 1, 'full', '2026-12-24T11:00:00Z'), reviews: [review(2,true)] };
 assert.deepEqual(buildPractice([full,one],topics).map(i => i.corrected), [true,false]);
 const later = { attempt: attempt('later',0,1,'full','2026-12-24T12:00:00Z'), reviews:[review(2)] };
 assert.deepEqual(buildPractice([full,one,later],topics).map(i=>i.corrected),[false,false]);
 const child = { attempt: attempt('child',1,1,'later','2026-12-24T13:00:00Z'), reviews:[review(2,true)] };
 assert.equal(fullAttemptRoot(child.attempt,[full.attempt,later.attempt,child.attempt]),'full');
 assert.equal(fullAttemptRoot({...child.attempt,user_id:'other'},[full.attempt,later.attempt,child.attempt]),null);
 assert.deepEqual(buildPractice([full,one,later,child],topics).map(i=>i.corrected),[true,false]);
 const retake={attempt:attempt('retake',4,4,null,'2026-12-24T14:00:00Z'),reviews:[1,2,3,4].map(n=>review(n,true))};
 assert.deepEqual(buildPractice([full,one,retake],topics),[]);
});
test('weighted accuracy and unassessed subjects never use averages or retry scores', () => {
 const full=attempt('a',1,1), another={...attempt('b',2,9),lesson_id:'other'};
 assert.equal(getAssessmentSummary([full,another]).percent,30);
 assert.equal(getAssessmentSummary([]).percent,null);
 assert.equal(latestFullQuizResults([full,{...full,id:'paused',status:'in_progress'},attempt('retry',1,1,'a')]).length,1);
});
test('saved quiz position restores feedback, respects original IDs and handles removed cursor', () => {
 assert.equal(restoredQuizIndex(['q2','q4'],['q2']),0);
 assert.equal(restoredQuizIndex(['q2','q4'],['q2'],'q4'),1);
 assert.equal(restoredQuizIndex(['q2','q4'],['q2','q4']),1);
 assert.equal(restoredQuizIndex(['q2','q4'],[],'old'),0);
});
test('per-learner preferences roundtrip and reject corrupt settings without mixing accounts', () => {
 const value={...defaultPreferences,appearance:'dark',readingSize:'larger',layout:'list',reading:{lesson:{part:3,offset:183,total:5}},quiz:{attempt:'q4'},topics:{bio:'topic'}};
 const storage=new Map([[preferenceKey('one'),JSON.stringify(value)]]);
 assert.deepEqual(parsePreferences(storage.get(preferenceKey('one'))),value);
 assert.deepEqual(parsePreferences(storage.get(preferenceKey('two'))),defaultPreferences);
 assert.notEqual(preferenceKey('one'),preferenceKey('two'));
 assert.deepEqual(parsePreferences('{broken'),defaultPreferences);
 assert.deepEqual(parsePreferences('null'),defaultPreferences);
 const corrupt=parsePreferences(JSON.stringify({appearance:'orange',reading:{bad:{part:-1,offset:10,total:2},bounded:{part:9,offset:2,total:3}},quiz:{bad:123,valid:'q2'}}));
 assert.equal(corrupt.appearance,'system'); assert.deepEqual(corrupt.reading,{bounded:{part:2,offset:2,total:3}}); assert.deepEqual(corrupt.quiz,{valid:'q2'});
 assert.deepEqual(readingSizes('larger'),{body:21,secondary:20,question:25});
 assert.equal(validateDisplayName('  Learner One  '),null); assert.ok(validateDisplayName('')); assert.ok(validateDisplayName('x'.repeat(51)));
});
test('lesson parts preserve real content, headings, math and hidden self-check', () => {
 const parts=lessonParts('Intro without headings.\r\n\r\n## Learning objective\r\nRecognise -4.\r\n\r\n## Explanation\r\n-4 = -4/1\r\n\r\n## Practice\r\nClassify 0.\r\n\r\nCheck: Whole and integer.');
 assert.equal(parts.length,4); assert.equal(parts[0].markdown,'Intro without headings.'); assert.equal(parts[1].kind,'objective');
 assert.equal(parts[2].markdown,'-4 = -4/1'); assert.equal(parts[3].markdown,'Classify 0.'); assert.equal(parts[3].answer,'Check: Whole and integer.');
 assert.equal(lessonParts('Unstructured content.')[0].markdown,'Unstructured content.');
});
test('subject presentation preserves extra authorised subjects and subscription never invents activation', () => {
 assert.deepEqual(subjectsFromTopics([...topics,{subjectId:'art',subjectTitle:'Art'},{subjectId:'phy',subjectTitle:'Physics'}]).map(s=>s.title),['Physics','Biology','Art']);
 for(const status of ['pending','cancelled','expired','inactive']) assert.equal(subscriptionPresentation({status}).active,false);
 assert.equal(subscriptionPresentation(null).label,'Free access');
 assert.equal(subscriptionPresentation({status:'active',active_until:'2000-01-01',plan_name:'Pilot'}).label,'Expired');
 assert.equal(subscriptionPresentation({status:'active',active_until:null,plan_name:'Pilot'}).active,true);
});
