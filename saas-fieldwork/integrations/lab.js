'use strict';

const stages = ['Learn', 'Practice', 'Assessment'];
const params = new URLSearchParams(location.search);
const isPackage = typeof packageCourse === 'string';
const apiPath = {
  id: 'integrations',
  title: 'REST APIs and Integrations',
  summary: 'Read your first customer record, retrieve a complete customer list, and connect a new-customer event to a notification.',
  level: 'Beginner',
  courses: lessons
};
const academyPaths = [apiPath, ...curriculum];
const courseId = isPackage ? packageCourse : params.get('course');
const path = academyPaths.find(item => item.courses.some(course => course.id === courseId))
  ?? academyPaths.find(item => item.id === params.get('path')) ?? apiPath;
const lesson = path.courses.find(item => item.id === courseId);
const pathLink = path.id === 'integrations' ? '?' : '?path=' + path.id;
const app = document.querySelector('#app');
const navBack = document.querySelector('#back');
const safe = text => String(text).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const readLocal = id => {
  try { return JSON.parse(localStorage.getItem(academyProgressKey(id))) || {}; }
  catch { return {}; }
};

function getScormApi() {
  let frame = window;
  for (let depth = 0; frame && depth < 30; depth++) {
    try {
      if (frame.API && typeof frame.API.LMSInitialize === 'function') return frame.API;
      frame = frame.parent !== frame ? frame.parent : frame.opener;
    } catch { break; }
  }
  return null;
}

const api = lesson && getScormApi();
let connected = false;
try { connected = !!api && String(api.LMSInitialize('')) === 'true'; }
catch { connected = false; }

const started = Date.now();
let active = connected;
let saveIssue = '';
let restored = lesson ? readLocal(lesson.id) : {};
if (connected) {
  restored = {};
  try {
    restored = JSON.parse(api.LMSGetValue('cmi.suspend_data')) || {};
  } catch { /* Start with empty state when no saved data exists. */ }
  if (api.LMSGetValue('cmi.core.lesson_status') === 'passed') restored.passed = true;
  const storedScore = api.LMSGetValue('cmi.core.score.raw');
  if (storedScore !== '' && /^\d+$/.test(storedScore)) restored.best = Math.max(restored.best ?? 0, Number(storedScore));
  const locationValue = api.LMSGetValue('cmi.core.lesson_location');
  if (/^[0-2]$/.test(locationValue)) restored.stage = Number(locationValue);
}
let state = {
  stage: [0, 1].includes(restored.stage) || (restored.stage === 2 && (restored.lab === true || restored.passed === true)) ? restored.stage : 0,
  lab: restored.lab === true || restored.passed === true,
  best: Number.isInteger(restored.best) && restored.best >= 0 && restored.best <= 100 ? restored.best : null,
  passed: restored.passed === true,
  checkpoint: Math.min(lesson?.practice?.length ?? 0, Math.max(0, Number.isInteger(restored.checkpoint) ? restored.checkpoint : 0)),
  draft: lesson?.id === 'verify-and-communicate-fix' && typeof restored.draft === 'string' ? restored.draft.slice(0, 600) : '',
  answers: lesson ? lesson.questions.map(([, options], index) => Number.isInteger(restored.answers?.[index]) && options[restored.answers[index]] !== undefined ? restored.answers[index] : null) : []
};
let grade = null;

function persist() {
  if (active) {
    const fields = {
      'cmi.core.lesson_location': String(state.stage),
      'cmi.suspend_data': JSON.stringify(state),
      'cmi.core.lesson_status': state.passed ? 'passed' : 'incomplete',
      'cmi.core.exit': state.passed ? '' : 'suspend'
    };
    if (state.best !== null) Object.assign(fields, {
      'cmi.core.score.min': '0', 'cmi.core.score.max': '100', 'cmi.core.score.raw': String(state.best)
    });
    const seconds = Math.floor((Date.now() - started) / 1000);
    const pad = value => String(value).padStart(2, '0');
    fields['cmi.core.session_time'] = pad(Math.min(9999, Math.floor(seconds / 3600))) + ':' + pad(Math.floor(seconds / 60) % 60) + ':' + pad(seconds % 60) + '.00';
    try {
      // Record score fields before reporting mastery.
      const order = Object.keys(fields).filter(field => field !== 'cmi.core.lesson_status');
      order.push('cmi.core.lesson_status');
      const results = order.map(field => String(api.LMSSetValue(field, fields[field])) === 'true');
      results.push(String(api.LMSCommit('')) === 'true');
      saveIssue = results.every(Boolean) ? '' : 'The LMS did not confirm all progress updates.';
    } catch { saveIssue = 'The LMS did not confirm your progress update.'; }
  } else {
    try { localStorage.setItem(academyProgressKey(lesson.id), JSON.stringify(state)); }
    catch { saveIssue = 'Progress is available for this session only.'; }
  }
  const issue = document.querySelector('#save-issue');
  if (issue) issue.textContent = saveIssue;
}

function finish() {
  if (!active) return;
  persist();
  try {
    if (String(api.LMSFinish('')) !== 'true') saveIssue = 'The LMS did not confirm the session exit.';
  } catch { saveIssue = 'The LMS did not confirm the session exit.'; }
  active = false;
}
window.addEventListener('pagehide', finish);
window.addEventListener('pageshow', event => {
  if (event.persisted && connected) location.reload();
});

function renderPath() {
  document.title = path.title + ' | SaaS Fieldwork';
  const progress = academyPathProgress(path);
  const pending = path.courses.find(item => !academyCourseStatus(item.id).completed);
  const count = path.courses.length;
  app.innerHTML = `
    <section class="intro">
      <p class="eyebrow">Learning path</p>
      <h1>${path.title}</h1>
      <p>${path.summary}</p>
      <p class="details">${count} courses and an applied capstone · 60–75 min · ${path.level}</p>
    </section>
    <div class="path-progress"><label for="path-progress">${progress.passed} of ${count} courses passed · Capstone ${progress.capstone ? 'passed' : 'pending'}</label><progress id="path-progress" value="${progress.passed}" max="${count}"></progress></div>
    <section class="catalog" aria-label="Courses">${path.courses.map((item, index) => {
      const saved = readLocal(item.id);
      const status = academyCourseStatus(item.id);
      const demoLabel = saved.passed ? 'Review demo' : saved.stage || saved.lab ? 'Resume demo' : 'Launch demo';
      const filename = academyScormPackages.get(item.id);
      return `<article class="panel catalog-card"><p class="eyebrow">Course ${index + 1} · ${item.minutes ?? '15–20 min'}</p>
        <h2>${item.title}</h2><p>${item.goal}</p><p class="eyebrow">${status.completed ? 'Passed' : item === pending ? 'Up next' : status.started ? 'In progress' : ''}</p><a class="button" href="../#course-overview/${item.id}">Course details</a>
        <div class="package-links"><a href="?course=${item.id}">${demoLabel}</a><a href="../#scorm/${item.id}">Open in SCORM player</a>
        <a href="packages/${filename}" download="${filename.replace('Launchpad_', 'SaaS_Fieldwork_')}">Download SCORM ZIP</a></div></article>`;
    }).join('')}</section>
    <section class="panel path-capstone"><h2>Earn your path badge</h2>
      <div class="badge-steps" aria-label="Pass all courses and the independent capstone to earn the path badge">
        <div><strong>Pass the courses</strong><span>${progress.passed} of ${count} passed</span></div>
        <b aria-hidden="true">+</b>
        <div><strong>Pass the capstone</strong><span>${progress.capstone ? 'Passed' : 'Independent lab'}</span></div>
        <b aria-hidden="true">=</b>
        <div class="badge-result"><strong>Path badge</strong><span>${progress.badge ? 'Earned' : 'Earned after both steps'}</span></div>
      </div>
      <a class="button" href="../#capstone/${path.id}">${progress.capstone ? 'Review capstone' : 'Open capstone'}</a></section>`;
  window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
}

function render(focusStage = false) {
  const index = path.courses.indexOf(lesson) + 1;
  document.title = lesson.title + ' | SaaS Fieldwork';
  app.innerHTML = `
    <section class="intro"><p class="eyebrow">${isPackage ? packagePathTitle : path.title} · Course ${isPackage ? courseNumber : index} · ${lesson.minutes ?? '15–20 min'}</p>
      <h1>${lesson.title}</h1><p>${lesson.goal}</p>
      <p class="details">${state.passed ? 'Passed · ' : ''}${connected ? 'LMS session' : 'Practice mode · progress stays in this browser'}</p>
      <p id="save-issue" role="status">${safe(saveIssue)}</p>
    </section>
    <nav class="stages" aria-label="Course steps">${stages.map((name, stage) => `<button type="button" data-stage="${stage}" ${state.stage === stage ? 'aria-current="step"' : ''} ${stage === 2 && !state.lab ? 'disabled' : ''}>${name}</button>`).join('')}</nav>
    <section id="step" class="panel" aria-labelledby="step-title"></section>
    ${connected ? '<button class="secondary exit" id="exit" type="button">Save and exit course</button>' : ''}`;
  app.querySelectorAll('[data-stage]').forEach(button => button.addEventListener('click', () => go(Number(button.dataset.stage))));
  app.querySelector('#exit')?.addEventListener('click', () => {
    finish();
    app.innerHTML = `<section class="panel"><h1 tabindex="-1" id="exit-title">Course session ended</h1><p>${saveIssue ? safe(saveIssue) : 'Your progress was submitted to the LMS.'} You can now close this lesson and return to the LMS.</p></section>`;
    app.querySelector('#exit-title').focus();
  });
  const step = document.querySelector('#step');
  [renderLearn, renderLab, renderQuiz][state.stage](step);
  if (focusStage) step.querySelector('#step-title').focus();
}

function go(stage) {
  state.stage = stage;
  persist();
  render(true);
}

function renderLearn(step) {
  step.innerHTML = `<h2 id="step-title" tabindex="-1">Your assignment</h2><p class="scenario">${lesson.scenario}</p>
    <div class="topics">${lesson.topics.map(([title, body, example]) => `<article><h3>${title}</h3><p>${body}</p><pre><code>${safe(example)}</code></pre></article>`).join('')}</div>
    ${lesson.source ? `<p class="source"><a href="${lesson.source[1]}" target="_blank" rel="noopener noreferrer">${lesson.source[0]}</a></p>` : ''}
    <button type="button" id="practice">Start practice</button>`;
  step.querySelector('#practice').onclick = () => go(1);
}

const customers = [
  {id:'cus_101', name:'Northwind Studio', status:'active'},
  {id:'cus_102', name:'Maple & Co.', status:'inactive'},
  {id:'cus_103', name:'Cedar Supply', status:'active'},
  {id:'cus_104', name:'Harbor Works', status:'active'},
  {id:'cus_105', name:'Linden Design', status:'inactive'}
];

function selectField(label, name, options) {
  return `<label>${label}<select name="${name}">${options.map(([value, text]) => `<option value="${value}">${text}</option>`).join('')}</select></label>`;
}

const configs = {
  'first-request': {
    controls: selectField('Method', 'method', [['GET','GET'],['POST','POST']]) +
      selectField('Resource', 'resource', [['/v1/customers','/v1/customers'],['/v1/customers/cus_101','/v1/customers/cus_101'],['/v1/customers/cus_999','/v1/customers/cus_999']]) +
      selectField('Authorization', 'auth', [['none','None'],['read','Demo token · customer read'],['limited','Demo token · no customer access']]),
    action: 'Send request',
    run(fields) {
      const request = fields.method + ' ' + fields.resource + (fields.auth === 'none' ? '' : '\nAuthorization: Bearer demo-' + fields.auth + '-token');
      if (fields.auth === 'none') return [request, '401 Unauthorized', {error:'A valid bearer token is required.'}, 'The lab request needs the read token.'];
      if (fields.auth === 'limited') return [request, '403 Forbidden', {error:'The token lacks customer read permission.'}, 'Select the read-only demo token.'];
      if (fields.method !== 'GET') return [request, '405 Method Not Allowed', {error:'This lab supports GET only.'}, 'Use GET for a read operation.'];
      if (fields.resource.endsWith('999')) return [request, '404 Not Found', {error:'Unknown customer.'}, 'Check the resource ID against your assignment.'];
      if (fields.resource.endsWith('101')) return [request, '200 OK', customers[0], 'You retrieved Northwind Studio’s record. Verify the returned customer ID.', true];
      return [request, '200 OK', {data:customers}, 'This request returned the collection. Try the individual resource path.'];
    }
  },
  'json-and-pagination': {
    controls: selectField('Customer status', 'status', [['all','All customers'],['active','Active'],['inactive','Inactive']]) +
      selectField('Page size', 'limit', [['1','1'],['2','2'],['3','3']]) +
      '<label>Cursor<input name="cursor" type="text" autocomplete="off" maxlength="40" placeholder="Leave blank for page 1"></label>',
    action: 'Fetch page',
    run(fields, lab) {
      const size = Number(fields.limit);
      const query = new URLSearchParams({limit:fields.limit});
      if (fields.status !== 'all') query.set('status', fields.status);
      const cursor = fields.cursor.trim();
      if (cursor) query.set('cursor', cursor);
      const request = 'GET /v1/customers?' + query;
      if (cursor && lab.cursor !== cursor) return [request, '400 Bad Request', {error:'Unknown cursor.'}, 'Use the next_cursor returned by your first request.'];
      if (cursor && lab.signature !== fields.status + '/' + fields.limit) return [request, '400 Bad Request', {error:'Cursor does not match the filter and page size.'}, 'Keep the same filter and page size when using the cursor.'];
      const matches = customers.filter(record => fields.status === 'all' || record.status === fields.status);
      const offset = cursor ? lab.offset : 0;
      const data = matches.slice(offset, offset + size);
      lab.offset = offset + size;
      lab.cursor = lab.offset < matches.length ? 'relay-' + lab.offset : null;
      lab.signature = fields.status + '/' + fields.limit;
      if (!cursor) lab.ids.clear();
      data.forEach(record => lab.ids.add(record.id));
      const complete = fields.status === 'active' && size === 2 && lab.cursor === null && lab.ids.size === 3;
      return [request, '200 OK', {data, next_cursor:lab.cursor}, complete ? 'Export complete. You collected the three distinct active customers.' :
        'Collected ' + lab.ids.size + ' distinct records. ' + (lab.cursor ? 'Use next_cursor to fetch the next page.' : 'For the assignment, start with Active, a page size of 2, and a blank cursor.'), complete];
    }
  },
  'webhook-lab': {
    controls: selectField('Subscribed event', 'subscription', [['customer.updated','customer.updated'],['customer.created','customer.created'],['invoice.paid','invoice.paid']]) +
      selectField('Test delivery', 'event', [['first','New customer · valid signature'],['retry','Redelivery · same ID'],['invalid','New customer · invalid signature'],['other','Customer updated · valid signature']]) +
      '<label class="check"><input type="checkbox" name="verify"> Require a valid signature</label><label class="check"><input type="checkbox" name="dedupe"> Ignore previously processed delivery IDs</label>',
    action: 'Send test delivery',
    run(fields, lab) {
      if (fields.subscription !== lab.subscription || !!fields.verify !== lab.verify || !!fields.dedupe !== lab.dedupe) {
        Object.assign(lab, {subscription:fields.subscription, verify:!!fields.verify, dedupe:!!fields.dedupe, seen:new Set(), notifications:0, retried:false, rejected:false});
      }
      const type = fields.event === 'other' ? 'customer.updated' : 'customer.created';
      const id = fields.event === 'invalid' ? 'delivery_102' : fields.event === 'other' ? 'delivery_103' : 'delivery_101';
      const request = 'POST https://notify.example/relaydesk\nDelivery ID: ' + id + '\n' + JSON.stringify({type, data:{id:'cus_101'}}, null, 2);
      const configured = lab.subscription === 'customer.created' && lab.verify && lab.dedupe;
      let status, result;
      if (fields.event === 'invalid' && lab.verify) {
        status = '401 Unauthorized'; result = 'Invalid signature rejected.';
        lab.rejected = lab.retried;
      } else if (type !== fields.subscription) {
        status = '204 No Content'; result = 'Event does not match the selected subscription.';
      } else if (lab.dedupe && lab.seen.has(id)) {
        status = '200 OK'; result = 'Repeat acknowledged. No second notification was sent.';
        if (fields.event === 'retry') lab.retried = true;
      } else {
        status = '202 Accepted'; result = 'Notification queued.';
        lab.seen.add(id); lab.notifications++;
      }
      const complete = configured && lab.notifications === 1 && lab.retried && lab.rejected;
      const hint = complete ? 'Receiver verified. One notification was queued, the repeat was acknowledged, and the invalid delivery was rejected.' :
        result + ' Notifications queued: ' + lab.notifications + '.';
      return [request, status, null, hint, complete];
    }
  }
};

function renderLab(step) {
  if (lesson.practice) { renderGuidedLab(step); return; }
  const config = configs[lesson.id];
  const lab = {ids:new Set(), seen:new Set(), offset:0};
  step.innerHTML = `<h2 id="step-title" tabindex="-1">Practice lab</h2><p>${lesson.task}</p>
    <div class="lab-grid">
      <form id="lab-form">${config.controls}<button>${config.action}</button></form>
      <div class="console" aria-label="Simulator output"><p class="eyebrow">Simulator output</p><pre id="console-output">Send a request to inspect the result.</pre></div>
    </div>
    <p id="lab-feedback" class="feedback" role="status">${state.lab ? 'Practice complete. The assessment is available.' : 'Use the controls to complete the assignment.'}</p>
    <button class="secondary" type="button" id="assess" ${state.lab ? '' : 'disabled'}>Start assessment</button>`;
  step.querySelector('#assess').onclick = () => go(2);
  step.querySelector('#lab-form').onsubmit = event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const [request, status, body, feedback, complete] = config.run(values, lab);
    step.querySelector('#console-output').textContent = request + '\n\nHTTP ' + status + (body ? '\n' + JSON.stringify(body, null, 2) : '');
    step.querySelector('#lab-feedback').textContent = feedback;
    if (complete && !state.lab) {
      state.lab = true;
      persist();
      step.querySelector('#assess').disabled = false;
      app.querySelector('[data-stage="2"]').disabled = false;
    }
  };
}

function renderGuidedLab(step, feedback = '') {
  const total = lesson.practice.length;
  const index = state.checkpoint;
  const current = lesson.practice[index];
  const composing = lesson.id === 'verify-and-communicate-fix';
  const done = !current && (!composing || state.lab);
  const heading = '<h2 id="step-title" tabindex="-1">Practice lab</h2>';
  const progress = `<label class="lab-progress">Decisions completed · ${index} of ${total}<progress value="${index}" max="${total}"></progress></label>`;
  step.innerHTML = heading + progress + (current ? `
    <div class="lab-grid">
      <div class="evidence">
        <h3>Case evidence</h3><pre><code>${safe(lesson.evidence[index])}</code></pre>
      </div>
      <form id="guided-form">
        <fieldset>
          <legend>${safe(current[0])}</legend>
          ${current[1].map((option, n) => `<label class="check"><input type="radio" name="decision" value="${n}" required> ${safe(option)}</label>`).join('')}
        </fieldset>
        <button>Apply decision</button>
      </form>
    </div>` : composing ? `
      <form id="customer-note">
        <label for="note"><strong>Draft a customer update</strong></label>
        <p id="note-help">Write two or three sentences covering impact, action taken, the five verified records, and the next scheduled run. Use the fictional case details.</p>
        <textarea id="note" name="note" minlength="30" maxlength="600" rows="5" required aria-describedby="note-help">${safe(state.draft)}</textarea>
        <button>Save draft</button>
      </form>` : '') +
    `<p id="lab-feedback" class="feedback" role="status">${safe(feedback || (done ? 'Practice complete. The assessment is available.' : 'Review the evidence and choose the next action.'))}</p>
    <button class="secondary" type="button" id="assess" ${state.lab ? '' : 'disabled'}>Start assessment</button>`;

  step.querySelector('#assess').onclick = () => go(2);
  const recordCompletion = () => {
    state.lab = true;
    app.querySelector('[data-stage="2"]').disabled = false;
  };
  const decisions = step.querySelector('#guided-form');
  if (decisions) decisions.onsubmit = event => {
    event.preventDefault();
    const choice = Number(new FormData(decisions).get('decision'));
    if (choice !== current[2]) {
      step.querySelector('#lab-feedback').textContent = 'Try again. ' + current[3];
      return;
    }
    state.checkpoint++;
    if (state.checkpoint === total && !composing) recordCompletion();
    persist();
    renderGuidedLab(step, current[3] + (state.lab ? ' Practice complete.' : ''));
    step.querySelector('#step-title').focus();
  };
  const draft = step.querySelector('#customer-note');
  if (draft) draft.onsubmit = event => {
    event.preventDefault();
    const input = draft.elements.note;
    const value = input.value.trim();
    if (value.length < 30) {
      step.querySelector('#lab-feedback').textContent = 'Add a short update that covers the verified outcome and follow-up.';
      return;
    }
    state.draft = value;
    recordCompletion();
    persist();
    step.querySelector('#lab-feedback').textContent = 'Draft saved. Compare it with the sample in Learn, then start the assessment.';
    step.querySelector('#assess').disabled = false;
    step.querySelector('#assess').focus();
  };
}

function renderQuiz(step) {
  const following = path.courses[path.courses.indexOf(lesson) + 1];
  step.innerHTML = `
    <h2 id="step-title" tabindex="-1">Scenario assessment</h2>
    <p>Answer all five questions. A score of 80% passes the course.${state.best === null ? '' : ' Best score: ' + state.best + '%.'}</p>
    <form id="quiz">${lesson.questions.map(([question, options], index) => `
      <fieldset><legend>${index + 1}. ${question}</legend>
      ${options.map((option, number) => `<label class="check"><input type="radio" name="q${index}" value="${number}" ${state.answers[index] === number ? 'checked' : ''} required> ${safe(option)}</label>`).join('')}
      ${grade === null ? '' : `<p class="feedback">${grade.correct[index] ? 'Correct.' : 'Review this one.'} ${lesson.questions[index][3]}</p>`}
      </fieldset>`).join('')}<button>Submit answers</button></form>
    ${grade !== null ? `<div id="grade" class="feedback" tabindex="-1"><strong>${grade.score}% · ${grade.score >= 80 ? 'Passed' : 'Review and try again'}</strong>${state.passed ? '<p>Course complete.</p>' : ''}</div>` : ''}
    ${!isPackage && state.passed ? `<div class="package-links"><a class="button secondary" href="${pathLink}">Return to learning path</a>
      <a class="button" href="${following ? '../#course-overview/' + following.id : '../#capstone/' + path.id}">${following ? 'Next course' : 'Open capstone'}</a></div>` : ''}`;
  const form = step.querySelector('#quiz');
  form.onchange = event => {
    const field = event.target;
    state.answers[Number(field.name.slice(1))] = Number(field.value);
    persist();
    if (grade !== null) {
      grade = null;
      step.querySelectorAll('fieldset .feedback, #grade').forEach(element => element.remove());
    }
  };
  form.onsubmit = event => {
    event.preventDefault();
    const entries = new FormData(form);
    state.answers = lesson.questions.map((_, index) => Number(entries.get('q' + index)));
    const correct = lesson.questions.map(([, , expected], index) => state.answers[index] === expected);
    const score = correct.filter(Boolean).length * 20;
    grade = {correct, score};
    state.best = Math.max(state.best ?? 0, score);
    state.passed ||= score >= 80;
    persist();
    render();
    document.querySelector('#grade').focus();
  };
}

if (isPackage) navBack.remove();
else if (lesson) {
  navBack.href = pathLink;
  navBack.textContent = 'Learning path';
}
if (lesson) {
  persist();
  render();
} else renderPath();
