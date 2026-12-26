import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';

const subjects = new Set(['MAT', 'PHY', 'BIO', 'CHE', 'CIV']);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const sha = value => createHash('sha256').update(value).digest('hex');
const normalized = value => value.trim().replace(/\s+/g, ' ').toLowerCase();
function fail(path, message) { throw new Error(`${path}: ${message}`); }
function object(value, keys, path) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(path, 'expected an object');
  for (const key of Object.keys(value)) if (!keys.includes(key)) fail(path, `unknown field ${key}`);
}
function text(value, path, max = 20000) {
  if (typeof value !== 'string' || !value.trim() || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) fail(path, `required text, at most ${max} characters, without control characters`);
  return value.trim().replace(/\r\n/g, '\n');
}
function markdown(value, path) {
  const result = text(value, path, 500000);
  if (/<\/?[a-z][^>]*>|!\[[^\]]*\]\(/i.test(result)) fail(path, 'raw HTML and Markdown images are unsupported; use the diagrams manifest');
  return result;
}
function integer(value, path, max = 10000) {
  if (!Number.isSafeInteger(value) || value < 1 || value > max) fail(path, `expected integer 1–${max}`);
  return value;
}
function list(value, path, max, empty = false) {
  if (!Array.isArray(value) || (!empty && value.length === 0) || value.length > max) fail(path, `expected ${empty ? '0' : '1'}–${max} entries`);
  return value;
}
function flag(value, path, fallback = false) {
  if (value !== undefined && typeof value !== 'boolean') fail(path, 'expected boolean');
  return value ?? fallback;
}
function unique(set, value, path) {
  if (set.has(value)) fail(path, 'duplicate identity, title or curriculum position');
  set.add(value);
}
function https(value, path) {
  const result = text(value, path, 2000);
  let url; try { url = new URL(result); } catch { fail(path, 'expected HTTPS URL'); }
  if (url.protocol !== 'https:' || url.username || url.password) fail(path, 'expected HTTPS URL without credentials');
  return result;
}
function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  return value;
}

/** Validate and normalise an offline Form 1 import. Never connects to a database. */
export function validateBundle(input, { baseDirectory = process.cwd(), allowPublished = false } = {}) {
  object(input, ['schemaVersion', 'packageId', 'educationLevelCode', 'review', 'topics'], 'bundle');
  if (input.schemaVersion !== 1 || input.educationLevelCode !== 'F1') fail('bundle', 'schemaVersion 1 and educationLevelCode F1 required');
  if (!/^[a-z0-9][a-z0-9-]{2,79}$/.test(input.packageId ?? '')) fail('packageId', 'use a stable 3–80 character lowercase package slug');
  const ids = new Set(), topicNames = new Set(), topicOrders = new Set(), assets = [];
  function id(value, path) {
    if (typeof value !== 'string' || !uuid.test(value) || /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(value)) fail(path, 'stable nonzero UUID required');
    const result = value.toLowerCase(); unique(ids, result, path); return result;
  }
  let hasPublished = false;
  const topics = list(input.topics, 'topics', 200).map((topic, ti) => {
    const path = `topics[${ti}]`;
    object(topic, ['id', 'operation', 'subjectCode', 'title', 'description', 'sortOrder', 'published', 'lessons'], path);
    if (!subjects.has(topic.subjectCode)) fail(path, 'unsupported Form 1 subjectCode');
    const operation = topic.operation ?? 'create';
    if (!['create', 'reference'].includes(operation)) fail(path, 'operation must be create or reference; edits require an explicit reviewed forward migration');
    const result = { id: id(topic.id, path), operation, subjectCode: topic.subjectCode, title: text(topic.title, path + '.title', 200), description: text(topic.description, path + '.description', 4000), sortOrder: integer(topic.sortOrder, path + '.sortOrder'), published: flag(topic.published, path + '.published') };
    unique(topicNames, topic.subjectCode + ':' + normalized(result.title), path);
    unique(topicOrders, topic.subjectCode + ':' + result.sortOrder, path);
    if (result.published && operation === 'create') hasPublished = true;
    const lessonNumbers = new Set(), lessonNames = new Set();
    result.lessons = list(topic.lessons, path + '.lessons', 500).map((lesson, li) => {
      const lp = `${path}.lessons[${li}]`;
      object(lesson, ['id', 'number', 'title', 'published', 'notesMd', 'summaryMd', 'source', 'questions', 'diagrams'], lp);
      const l = { id: id(lesson.id, lp), number: integer(lesson.number, lp + '.number'), title: text(lesson.title, lp + '.title', 200), published: flag(lesson.published, lp + '.published'), notesMd: markdown(lesson.notesMd, lp + '.notesMd'), summaryMd: markdown(lesson.summaryMd, lp + '.summaryMd') };
      unique(lessonNumbers, l.number, lp); unique(lessonNames, normalized(l.title), lp);
      if (l.published && !result.published) fail(lp, 'published lesson requires published parent topic');
      hasPublished ||= l.published;
      object(lesson.source, ['document', 'url', 'pages', 'competence'], lp + '.source');
      l.source = Object.fromEntries(['document', 'url', 'pages', 'competence'].map(key => [key, key === 'url' ? https(lesson.source[key], lp + '.source.url') : text(lesson.source[key], lp + '.source.' + key, 4000)]));
      const numbers = new Set(), prompts = new Set();
      l.questions = list(lesson.questions ?? [], lp + '.questions', 100, !l.published).map((question, qi) => {
        const qp = `${lp}.questions[${qi}]`;
        object(question, ['id', 'number', 'promptMd', 'options', 'correctOption', 'workedSolutionMd', 'learningObjective', 'published', 'includedInQuiz'], qp);
        object(question.options, ['A', 'B', 'C', 'D'], qp + '.options');
        const q = { id: id(question.id, qp), number: integer(question.number, qp + '.number'), promptMd: markdown(question.promptMd, qp + '.promptMd'), options: Object.fromEntries(['A', 'B', 'C', 'D'].map(key => [key, markdown(question.options[key], qp + '.options.' + key)])), correctOption: question.correctOption, workedSolutionMd: markdown(question.workedSolutionMd, qp + '.workedSolutionMd'), learningObjective: text(question.learningObjective, qp + '.learningObjective', 2000), published: flag(question.published, qp + '.published'), includedInQuiz: flag(question.includedInQuiz, qp + '.includedInQuiz', true) };
        if (!['A', 'B', 'C', 'D'].includes(q.correctOption)) fail(qp, 'correctOption must be A, B, C or D');
        if (new Set(Object.values(q.options).map(normalized)).size !== 4) fail(qp, 'answer options must be distinct');
        unique(numbers, q.number, qp); unique(prompts, normalized(q.promptMd), qp);
        if (q.published && !l.published) fail(qp, 'published question requires a published lesson');
        return q;
      });
      if (l.published && !l.questions.some(q => q.published && q.includedInQuiz)) fail(lp, 'published lesson requires an included, published quiz question');
      l.diagrams = list(lesson.diagrams ?? [], lp + '.diagrams', 100, true).map((diagram, di) => {
        const dp = `${lp}.diagrams[${di}]`;
        object(diagram, ['key', 'path', 'sha256', 'alt', 'caption', 'width', 'height', 'sourceUrl', 'rights'], dp);
        if (!/^[a-z][a-z0-9-]{1,79}$/.test(diagram.key ?? '')) fail(dp, 'stable diagram key required');
        if (typeof diagram.path !== 'string' || isAbsolute(diagram.path) || diagram.path.includes('\\') || diagram.path.split('/').some(p => !p || p === '.' || p === '..') || !/\.(png|jpe?g|webp|svg)$/i.test(diagram.path)) fail(dp, 'use a relative PNG/JPEG/WebP/SVG path without traversal');
        const base = realpathSync(baseDirectory), local = realpathSync(resolve(base, diagram.path));
        const rel = relative(base, local); if (rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) fail(dp, 'asset escapes bundle directory');
        if (!statSync(local).isFile() || statSync(local).size > 10 * 1024 * 1024) fail(dp, 'asset must be a file of at most 10 MB');
        const bytes = readFileSync(local);
        if (!/^[a-f0-9]{64}$/.test(diagram.sha256 ?? '') || sha(bytes) !== diagram.sha256) fail(dp, 'asset SHA-256 mismatch');
        if (/\.svg$/i.test(local)) {
          const svg = bytes.toString('utf8');
          if (!/<svg\b/i.test(svg) || /<!DOCTYPE|<!ENTITY|<script|foreignObject|\bon\w+\s*=|(?:href\s*=\s*["'](?!#))|url\(\s*["']?(?!#)/i.test(svg)) fail(dp, 'SVG must be self-contained without scripts, events or external references');
        } else if (!(bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) || bytes.subarray(0, 3).equals(Buffer.from([255,216,255])) || bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP')) fail(dp, 'asset file does not contain a recognised raster image');
        const asset = { lessonId: l.id, key: diagram.key, path: diagram.path, sha256: diagram.sha256, alt: text(diagram.alt, dp + '.alt', 2000), caption: text(diagram.caption, dp + '.caption', 4000), width: integer(diagram.width, dp + '.width', 20000), height: integer(diagram.height, dp + '.height', 20000), sourceUrl: https(diagram.sourceUrl, dp + '.sourceUrl'), rights: text(diagram.rights, dp + '.rights', 4000) };
        unique(new Set(assets.filter(a => a.lessonId === l.id).map(a => a.key)), asset.key, dp);
        if (!l.notesMd.includes(`[[diagram:${asset.key}]]`)) fail(dp, 'notes must identify diagram placement using [[diagram:key]]');
        assets.push(asset); return asset;
      });
      for (const match of l.notesMd.matchAll(/\[\[diagram:([^\]]+)\]\]/g)) if (!l.diagrams.some(d => d.key === match[1])) fail(lp, `missing diagram ${match[1]}`);
      if (l.diagrams.length && l.published) fail(lp, 'diagram lessons remain draft until approved native rendering and protected storage integration');
      return l;
    });
    return result;
  });
  let review;
  if (input.review !== undefined) {
    object(input.review, ['reviewedBy', 'reviewedOn', 'reference', 'rightsConfirmed'], 'review');
    review = { reviewedBy: text(input.review.reviewedBy, 'review.reviewedBy', 200), reviewedOn: text(input.review.reviewedOn, 'review.reviewedOn', 10), reference: text(input.review.reference, 'review.reference', 2000), rightsConfirmed: input.review.rightsConfirmed };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(review.reviewedOn) || !Number.isFinite(Date.parse(review.reviewedOn)) || new Date(review.reviewedOn).toISOString().slice(0, 10) !== review.reviewedOn || review.rightsConfirmed !== true) fail('review', 'valid review date and confirmed source rights required');
  }
  if (hasPublished && (!allowPublished || !review)) fail('bundle', 'publishing requires --allow-published plus explicit review metadata');
  return { schemaVersion: 1, packageId: input.packageId, educationLevelCode: 'F1', ...(review ? { review } : {}), topics };
}

const literal = value => "'" + value.replaceAll("'", "''") + "'";
const bool = value => value ? 'true' : 'false';
const titleExpr = column => `lower(regexp_replace(btrim(${column}),'\\s+',' ','g'))`;
/** Compile append-only SQL. The caller must validate first. No connection or execution. */
export function compileBundle(input, options) {
  const bundle = validateBundle(input, options);
  const digest = sha(JSON.stringify(stable(bundle)));
  const version = `content-import:${bundle.packageId}:${digest}`;
  const q = literal;
  const lines = [
    '-- Offline content import. Review and rehearse against a verified restore before any approved deployment.',
    '-- Answer keys occur only in private.question_answer_keys. Never package this SQL or its input in the app.',
    'begin;', "set local lock_timeout='5s';", "set local statement_timeout='120s';",
    `do $klassmate_import_${digest.slice(0, 16)}$`, 'declare v_subject uuid;', 'begin',
    "perform pg_advisory_xact_lock(hashtextextended('klassmate-content-import',0));",
    `if exists(select 1 from private.content_installations where version=${q(version)}) then return; end if;`,
    `if exists(select 1 from private.content_installations where version like ${q('content-import:' + bundle.packageId + ':%')}) then raise exception 'Package ID already applied with a different payload'; end if;`,
  ];
  const guard = (condition, message) => lines.push(`if ${condition} then raise exception ${q(message)}; end if;`);
  for (const topic of bundle.topics) {
    lines.push(`select id into v_subject from public.subjects where code=${q(topic.subjectCode)};`);
    guard('v_subject is null', `Missing subject ${topic.subjectCode}; import cannot create a new subject`);
    const topicIdentity = `id=${q(topic.id)} and education_level_code='F1' and subject_id=v_subject and title=${q(topic.title)} and sort_order=${topic.sortOrder} and published=${bool(topic.published)}`;
    if (topic.operation === 'reference') guard(`not exists(select 1 from public.topics where ${topicIdentity})`, `Existing topic ${topic.id} does not match the reviewed reference`);
    else {
      guard(`exists(select 1 from public.topics where id=${q(topic.id)} or (education_level_code='F1' and subject_id=v_subject and (${titleExpr('title')}=${q(normalized(topic.title))} or sort_order=${topic.sortOrder})))`, `Topic identity/title/order collision ${topic.id}; existing topics require operation reference`);
      lines.push(`insert into public.topics(id,education_level_code,subject_id,title,description,sort_order,published) values(${q(topic.id)},'F1',v_subject,${q(topic.title)},${q(topic.description)},${topic.sortOrder},${bool(topic.published)});`);
    }
    for (const lesson of topic.lessons) {
      guard(`exists(select 1 from public.lessons where id=${q(lesson.id)} or (topic_id=${q(topic.id)} and (lesson_number=${lesson.number} or ${titleExpr('title')}=${q(normalized(lesson.title))})))`, `Lesson identity/title/order collision ${lesson.id}; imports never overwrite existing lessons`);
      lines.push(`insert into public.lessons(id,topic_id,title,lesson_number,is_free,published) values(${q(lesson.id)},${q(topic.id)},${q(lesson.title)},${lesson.number},false,${bool(lesson.published)});`);
      lines.push(`insert into public.lesson_content(lesson_id,notes_md,summary_md) values(${q(lesson.id)},${q(lesson.notesMd)},${q(lesson.summaryMd)});`);
      const source = lesson.source;
      lines.push(`insert into public.lesson_sources(lesson_id,document,url,pages,competence) values(${q(lesson.id)},${q(source.document)},${q(source.url)},${q(source.pages)},${q(source.competence)});`);
      for (const question of lesson.questions) {
        guard(`exists(select 1 from public.questions where id=${q(question.id)} or (lesson_id=${q(lesson.id)} and question_number=${question.number}))`, `Question identity/order collision ${question.id}; create a new version to preserve assessment history`);
        lines.push(`insert into public.questions(id,lesson_id,question_number,prompt_md,option_a,option_b,option_c,option_d,learning_objective,published,included_in_quiz) values(${q(question.id)},${q(lesson.id)},${question.number},${q(question.promptMd)},${['A','B','C','D'].map(key => q(question.options[key])).join(',')},${q(question.learningObjective)},${bool(question.published)},${bool(question.includedInQuiz)});`);
        lines.push(`insert into private.question_answer_keys(question_id,correct_option,worked_solution_md) values(${q(question.id)},${q(question.correctOption)},${q(question.workedSolutionMd)});`);
      }
    }
  }
  lines.push(`insert into private.content_installations(version) values(${q(version)});`, `end; $klassmate_import_${digest.slice(0, 16)}$;`, 'commit;', '');
  const sql = lines.join('\n');
  // Dollar quoting must not be breakable by authored text embedded in the body.
  if (sql.split(`$klassmate_import_${digest.slice(0, 16)}$`).length !== 3) fail('bundle', 'SQL delimiter collision');
  const lessons = bundle.topics.flatMap(t => t.lessons);
  const manifest = { schemaVersion: 1, packageId: bundle.packageId, payloadSha256: digest, sqlSha256: sha(sql), review: bundle.review ?? null, topics: bundle.topics.map(t => ({ id: t.id, subjectCode: t.subjectCode, operation: t.operation, published: t.published })), lessons: lessons.map(l => ({ id: l.id, number: l.number, published: l.published, questions: l.questions.map(question => ({ id: question.id, number: question.number, published: question.published })) })), diagrams: lessons.flatMap(l => l.diagrams), limitations: ['Diagram assets are validated and staged only; no storage upload, metadata deployment or native rendering is performed.'] };
  return { bundle, sql, manifest };
}
