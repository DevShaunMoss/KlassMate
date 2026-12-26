// Explicit release smoke test: creates two temporary learners and removes only
// those learners in finally. Never run automatically from CI or in another project.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync,writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { createClient } from '@supabase/supabase-js';
import release from './validate-release-env.cjs';
if(!process.argv.includes('--run'))throw new Error('Pass --run to verify the official hosted MVP using temporary test learners.');
const env={...parseEnv(readFileSync('.env','utf8')),...process.env};
release.validateReleaseEnvironment(env);
const url=env.EXPO_PUBLIC_SUPABASE_URL,key=env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const publicClient=()=>createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
let adminKey=env.SUPABASE_SERVICE_ROLE_KEY;
if(!adminKey){
  let raw;
  try {
    raw=process.platform==='win32'
      ?execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','supabase projects api-keys --remote=uccycvuumjhfrxfnvyzo --reveal --output json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:90000})
      :execFileSync('supabase',['projects','api-keys','--remote=uccycvuumjhfrxfnvyzo','--reveal','--output','json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:90000});
  }catch{throw new Error('Could not obtain the official administrative key securely; no users created.');}
  const parsed=JSON.parse(raw),keys=Array.isArray(parsed)?parsed:parsed.rows??parsed.api_keys??[];
  const found=keys.find(k=>k.role==='service_role'||k.name==='service_role'||k.type==='secret');
  adminKey=found?.api_key??found?.key??found?.value;
  raw=undefined;
}
if(!adminKey)throw new Error('Official administrative key unavailable; no users created.');
const admin=createClient(url,adminKey,{auth:{persistSession:false,autoRefreshToken:false}});
const must=(r,operation)=>{if(r.error)throw new Error(operation+': '+r.error.message);return r.data;};
must(await admin.auth.admin.listUsers({page:1,perPage:1}),'Verify cleanup access');
const tag=randomBytes(5).toString('hex');
const password=randomBytes(24).toString('base64url')+'aA9!';
const created=[];
const report={projectRef:'uccycvuumjhfrxfnvyzo',startedAt:new Date().toISOString(),subjects:[],checks:[],cleanup:false};
let learner=publicClient(),other=publicClient();
const content=JSON.parse(readFileSync(new URL('../supabase/pilot-lessons.json',import.meta.url),'utf8'));
const receipt=process.env.KLASSMATE_VERIFICATION_RECEIPT||'tmp/hosted-verification.json';
async function signup(client,suffix){
  const email=`klassmate-release-${tag}-${suffix}@example.invalid`;
  const data=must(await client.auth.signUp({email,password,options:{data:{username:`km_${tag}_${suffix}`,education_level_code:'F1'}}}),'Public email signup');
  if(data.user)created.push(data.user.id);
  assert.ok(data.session,'Public signup should create a usable session with the existing Auth configuration');
  return {id:data.user.id,email,session:data.session};
}
try{
  const one=await signup(learner,'a');
  const two=await signup(other,'b');
  report.checks.push('public email signup, profile trigger and authenticated sessions');
  const profile=must(await learner.from('learner_profiles').select('user_id,education_level_code'),'Profile read');
  assert.equal(profile.length,1);assert.equal(profile[0].user_id,one.id);assert.equal(profile[0].education_level_code,'F1');
  const subjects=must(await learner.from('subjects').select('id,code,title'),'Subjects');
  assert.deepEqual(subjects.map(s=>s.code).sort(),['BIO','CHE','CIV','MAT','PHY']);
  const topics=must(await learner.from('topics').select('id,subject_id,education_level_code,sort_order'),'Topics');
  const lessons=must(await learner.from('lessons').select('id,topic_id,is_free,published,lesson_number'),'Lessons');
  const sources=must(await learner.from('lesson_sources').select('lesson_id'),'Sources');
  assert.equal(sources.length,5);
  const access=must(await learner.rpc('get_lesson_access',{p_lesson_ids:lessons.map(l=>l.id)}),'Final access metadata');
  assert.equal(access.length,lessons.length);
  for(const subject of subjects){
    const ordered=lessons.filter(l=>topics.find(t=>t.id===l.topic_id)?.subject_id===subject.id).sort((a,b)=>{
      const ta=topics.find(t=>t.id===a.topic_id),tb=topics.find(t=>t.id===b.topic_id);
      return ta.sort_order-tb.sort_order||ta.id.localeCompare(tb.id)||a.lesson_number-b.lesson_number||a.id.localeCompare(b.id);
    });
    for(const [i,lesson] of ordered.entries()){
      const rule=access.find(a=>a.lesson_id===lesson.id);assert.ok(rule);
      assert.equal(rule.is_free,subject.code==='MAT'||i===0);
      assert.equal(rule.can_access,rule.is_free,'New unsubscribed test learner must match free catalogue access');
    }
  }
  report.checks.push('Hosted access RPC matches all visible Mathematics and the single opening lesson per other subject');
  let refreshToken=one.session.refresh_token,firstAttempt;
  for(const subject of subjects){
    const opening=sources.map(s=>lessons.find(l=>l.id===s.lesson_id)).find(l=>topics.find(t=>t.id===l?.topic_id)?.subject_id===subject.id);
    assert.ok(opening?.is_free&&opening.published);
    const lessonId=opening.id;
    const questions=must(await learner.from('questions').select('id,prompt_md,question_number').eq('lesson_id',lessonId).eq('included_in_quiz',true).order('question_number'),'Opening questions');
    assert.equal(questions.length,4);
    const course=content.find(c=>c.code===subject.code);
    const answer=q=>{const expected=course.questions.find(x=>x.prompt===q.prompt_md);assert.ok(expected);return expected.answer;};
    must(await learner.rpc('mark_lesson_started',{p_lesson_id:lessonId}),'Open lesson');
    const attempt=must(await learner.rpc('start_lesson_quiz',{p_lesson_id:lessonId,p_client_request_key:`${tag}-${subject.code}-full`,p_retry_of:null}),'Start quiz');
    firstAttempt??=attempt;
    assert.equal(must(await learner.from('lesson_progress').select('lesson_id').eq('lesson_id',lessonId),'Progress before completion').length,0);
    const assigned=must(await learner.from('quiz_attempt_questions').select('question_id,lesson_id').eq('quiz_attempt_id',attempt),'Assignment');
    assert.equal(assigned.length,4);assert.ok(assigned.every(q=>q.lesson_id===lessonId));
    const wrong=q=>answer(q)==='A'?'B':'A';
    must(await learner.rpc('submit_answer',{p_quiz_attempt_id:attempt,p_question_id:questions[0].id,p_selected_option:answer(questions[0])}),'Record first answer');
    assert.ok((await learner.rpc('finish_quiz_attempt',{p_quiz_attempt_id:attempt})).error,'Incomplete quiz must not finish');
    const reconnected=publicClient();
    const refreshed=must(await reconnected.auth.refreshSession({refresh_token:refreshToken}),'Refresh session in a new client');
    refreshToken=refreshed.session.refresh_token;learner=reconnected;
    assert.equal(must(await learner.rpc('get_saved_quiz_answers',{p_quiz_attempt_id:attempt}),'Recover saved answers').length,1);
    assert.equal(must(await learner.rpc('start_lesson_quiz',{p_lesson_id:lessonId,p_client_request_key:`${tag}-${subject.code}-resume`,p_retry_of:null}),'Resume quiz'),attempt);
    for(const [i,question] of questions.entries())if(i>0)must(await learner.rpc('submit_answer',{p_quiz_attempt_id:attempt,p_question_id:question.id,p_selected_option:i%2?wrong(question):answer(question)}),'Answer question');
    const result=must(await learner.rpc('finish_quiz_attempt',{p_quiz_attempt_id:attempt}),'Finish quiz')[0];
    assert.equal(result.score,2);assert.equal(result.total_questions,4);
    assert.deepEqual(must(await learner.rpc('finish_quiz_attempt',{p_quiz_attempt_id:attempt}),'Repeat finish')[0],result);
    const original=must(await learner.rpc('get_quiz_attempt_review',{p_quiz_attempt_id:attempt}),'Saved feedback');assert.equal(original.length,4);
    const single=must(await learner.rpc('start_lesson_quiz',{p_lesson_id:lessonId,p_client_request_key:tag+'-'+subject.code+'-single',p_retry_of:attempt,p_question_ids:[questions[1].id]}),'Start exact subset');
    const singleAssigned=must(await learner.from('quiz_attempt_questions').select('question_id').eq('quiz_attempt_id',single),'Subset assignment');
    assert.deepEqual(singleAssigned.map(q=>q.question_id),[questions[1].id]);
    must(await learner.rpc('submit_answer',{p_quiz_attempt_id:single,p_question_id:questions[1].id,p_selected_option:answer(questions[1])}),'Correct single retry');
    const singleResult=must(await learner.rpc('finish_quiz_attempt',{p_quiz_attempt_id:single}),'Finish single retry')[0];assert.equal(singleResult.score,1);assert.equal(singleResult.total_questions,1);
    const retry=must(await learner.rpc('start_lesson_quiz',{p_lesson_id:lessonId,p_client_request_key:`${tag}-${subject.code}-retry`,p_retry_of:attempt}),'Start missed-question retry');
    const retryQuestions=must(await learner.from('quiz_attempt_questions').select('question_id').eq('quiz_attempt_id',retry),'Retry assignment');
    assert.notEqual(retry,single,'Full missed set must not resume the single-question scope');
    assert.deepEqual(retryQuestions.map(q=>q.question_id).sort(),[questions[1].id,questions[3].id].sort());
    for(const q of [questions[1],questions[3]])must(await learner.rpc('submit_answer',{p_quiz_attempt_id:retry,p_question_id:q.id,p_selected_option:answer(q)}),'Correct retry answer');
    const retryResult=must(await learner.rpc('finish_quiz_attempt',{p_quiz_attempt_id:retry}),'Finish retry')[0];
    assert.equal(retryResult.score,2);assert.equal(retryResult.total_questions,2);
    const saved=must(await learner.from('quiz_attempts').select('score,total_questions').eq('id',attempt).single(),'Full result remains separate');
    assert.equal(saved.score,2);assert.equal(saved.total_questions,4);
    assert.deepEqual(must(await learner.rpc('get_quiz_attempt_review',{p_quiz_attempt_id:attempt}),'Original answers preserved'),original);
    assert.equal(must(await learner.from('lesson_progress').select('verified_attempt_id').eq('lesson_id',lessonId),'One verified completion').length,1);
    report.subjects.push({code:subject.code,fullScore:'2/4',singleRetryScore:'1/1',retryScore:'2/2',resume:true,persisted:true});
    console.log(subject.title+': signup session, four-question quiz, resume, saved 2/4 result, exact 1/1 subset and separate 2/2 missed-set retry verified');
  }
  assert.equal(must(await other.from('quiz_attempts').select('id').eq('id',firstAttempt),'Other learner privacy').length,0);
  assert.equal(must(await other.from('lesson_progress').select('lesson_id'),'Other learner progress').length,0);
  const review=await other.rpc('get_quiz_attempt_review',{p_quiz_attempt_id:firstAttempt});
  assert.ok(review.error||review.data.length===0);
  must(await learner.auth.signOut({scope:'local'}),'Sign out');
  learner=publicClient();must(await learner.auth.signInWithPassword({email:one.email,password}),'Password sign-in after sign-out');
  const progress=must(await learner.from('lesson_progress').select('lesson_id,verified_attempt_id'),'Persistent progress');
  assert.equal(progress.length,5);assert.ok(progress.every(p=>p.verified_attempt_id));
  report.checks.push('five subjects; abandonment/resume; complete answer requirement; exact retries; idempotent finish; learner isolation; refresh and password sign-in persistence');
  report.success=true;
}catch(error){report.success=false;report.error=error.message;throw error;}
finally{
  const failures=[];
  for(const id of created){const r=await admin.auth.admin.deleteUser(id);if(r.error)failures.push(id);}
  report.cleanup=failures.length===0;
  report.finishedAt=new Date().toISOString();
  writeFileSync(receipt,JSON.stringify(report,null,2)+'\n');
  if(failures.length){console.error('Cleanup needs attention for temporary test user IDs: '+failures.join(', '));process.exitCode=1;}
  else console.log('Temporary release learners removed; existing learner accounts were not changed.');
}
