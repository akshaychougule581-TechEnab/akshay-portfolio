const courses = [
  {id:'api', icon:'{ }', title:'API Integration Essentials', track:'Integrations', level:'Foundation', summary:'Read API contracts, paginate safely, and build a resilient sync.', lessons:[
    ['Read an API contract','Start with the method, resource path, authentication scheme, and response schema. Use a test tenant to confirm what a successful response looks like. Record the status code and request ID when you debug.','Which value helps support trace an individual request?','Request ID','Tenant display name','Page size'],
    ['Paginate a collection','A cursor is an opaque pointer returned by the service. Send it unchanged with the next request. Stop when the response has no next cursor and persist your checkpoint after processing a page.','When should the client stop fetching pages?','When there is no next cursor','After exactly two pages','When a request ID appears'],
    ['Handle retries','Use exponential backoff with jitter for transient failures and honor Retry-After on rate limits. For writes, use the same idempotency key across attempts when supported.','What should you reuse when retrying a supported write?','The idempotency key','A new customer ID','The most recent page cursor']]},
  {id:'hooks',icon:'⌁',title:'Reliable Webhook Delivery',track:'Integrations',level:'Intermediate',summary:'Verify, acknowledge, and process event delivery reliably.',lessons:[
    ['Verify incoming events','Verify the signature using the raw request body and the endpoint secret before processing. Apply the provider’s timestamp tolerance to reject stale deliveries.','Which body should signature verification use?','The raw body','A reformatted JSON object','An empty body'],
    ['Acknowledge and process','After verification, durably queue the event before returning success. Workers can process queued work independently of the sender’s request deadline.','When should you acknowledge acceptance?','After durable acceptance','Before verifying the signature','Before reading the body'],
    ['Deduplicate deliveries','Record each provider event ID with a uniqueness constraint, scoped to the appropriate provider and account. Make updates idempotent so duplicate deliveries do not repeat side effects.','What makes a suitable deduplication key?','The scoped provider event ID','The event title','The delivery time alone']]},
  {id:'onboard',icon:'◎',title:'Technical Onboarding',track:'Customer Enablement',level:'Foundation',summary:'Plan a rollout around ownership, readiness, and measurable outcomes.',lessons:[
    ['Define success','Capture the customer outcome, the owner, and an observable acceptance criterion. For example, a nightly sync must import all eligible records before 06:00 for five business days.','What belongs in an acceptance criterion?','An observable outcome','An unassigned task','A broad aspiration'],
    ['Run a pilot','Select a representative cohort and agree on entry criteria, test scenarios, and a rollback decision owner. Use pilot results to refine documentation and support handoffs.','What should the team identify before the pilot?','The rollback decision owner','The final launch announcement','The next renewal date'],
    ['Hand off to support','Share the operating runbook, known limitations, escalation contacts, and sample diagnostic logs. Review the handoff with the people who will own the service.','What helps support escalate effectively?','Named escalation contacts','A launch slogan','A list of unrelated features']]}
];
const key = 'launchpad-academy-v1';
let state;
try { state = JSON.parse(localStorage.getItem(key)) || {}; } catch {state = {};}
const view = document.querySelector('#view');
const done = course => state[course.id]?.done ?? [];
const enrolled = course => Boolean(state[course.id]);
const passed = course => done(course).length === course.lessons.length;
const url = (c, n = 0) => '#course/' + c.id + '/' + n;
const next = c => Math.max(0, c.lessons.findIndex((_, i) => !done(c).includes(i)));
const save = () => { try {localStorage.setItem(key, JSON.stringify(state)); return true;} catch {return false;} };
function card(c) {
  return `<article class="card"><div class="art" aria-hidden="true">${c.icon}</div><div class="meta">${c.track} · ${c.level}</div><h3>${c.title}</h3><p>${c.summary}</p><p>${done(c).length} of ${c.lessons.length} lessons passed</p><progress aria-label="${c.title} progress" value="${done(c).length}" max="${c.lessons.length}"></progress><a class="btn" href="${url(c,next(c))}">${passed(c)?'Review course':enrolled(c)?'Resume course':'View course'}</a></article>`;
}
const integrationPath = {
  id:'integrations',
  title:'REST APIs and Integrations',
  summary:'Send an authenticated request, retrieve a complete customer list, and configure a webhook receiver.',
  courses:lessons
};
const learningPaths = [curriculum[0], integrationPath, ...curriculum.slice(1)];
function pathGrid() {
  return `<section class="learning-paths" aria-labelledby="learning-paths-title"><div class="row"><h2 id="learning-paths-title">Learning paths</h2></div>
    <div class="path-grid">${learningPaths.map(path => {
      const progress = academyPathProgress(path);
      const href = path.id === 'integrations' ? 'integrations/' : 'integrations/?path=' + path.id;
      return `<article class="card path-card"><p class="meta">${path.courses.length} courses · 1 applied capstone</p><h3>${path.title}</h3><p>${path.summary}</p>
        <label>${progress.passed} of ${path.courses.length} courses passed<progress value="${progress.passed}" max="${path.courses.length}"></progress></label>
        <a class="btn primary" href="${href}">Open learning path</a></article>`;
    }).join('')}<article class="card path-card"><p class="meta">5 modules · 1 applied capstone</p><h3>${industrialEssentialsTitle}</h3><p>${industrialEssentialsSummary}</p>
      <a class="btn primary" href="industrial-ai/">Open learning path</a></article></div></section>`;
}
const grid = items => '<div class="grid">' + items.map(card).join('') + '</div>';
function render() {
  const [page, id, index] = location.hash.slice(1).split('/');
  const course = courses.find(c => c.id === id);
  const section = page === 'paths' || page === 'roles' || page === 'persona' ? 'home' : page || 'home';
  document.querySelectorAll('aside nav a, aside a.profile').forEach(a => {
    if(a.hash === '#' + section) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  if(page === 'events' || page === 'persona') {
    view.innerHTML = page === 'events' ? eventsPage(id) : personaPage(id);
    return;
  }
  if(page === 'course-overview' || page === 'capstone') {
    if(page === 'capstone') renderCapstone(view, id);
    else view.innerHTML = renderCourseOverview(id);
    return;
  }
  if(page === 'scorm') {
    renderScorm(view, id);
    return;
  }
  if(page === 'catalog') {
    view.innerHTML = '<h1>Course catalog</h1><p class="muted">Build practical skills for SaaS implementation and customer enablement.</p>' + pathGrid() + renderCourseFinder() + '<div class="row"><h2>Standalone lessons</h2></div><div class="toolbar"><input id="search" type="search" aria-label="Search courses" placeholder="Search courses"><select id="track" aria-label="Filter by track"><option>All tracks</option><option>Integrations</option><option>Customer Enablement</option></select></div><div id="results"></div>';
    bindCourseFinder(view);
    const search = document.querySelector('#search');
    const track = document.querySelector('#track');
    const filter = () => {
      const items = courses.filter(c => (track.selectedIndex === 0 || c.track === track.value) && [c.title,c.summary,c.level].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()));
      document.querySelector('#results').innerHTML = items.length ? grid(items) : '<p>No courses match your search.</p>';
    };
    search.addEventListener('input',filter);
    track.addEventListener('change',filter);
    filter();
    return;
  }
  if(page === 'learning') {
    const items = courses.filter(enrolled);
    view.innerHTML = renderAcademyProgress() + '<div class="row"><h2>Standalone lessons</h2></div>' + (items.length ? grid(items) :
      '<div class="sheet"><p>Your enrolled standalone lessons will appear here.</p><a class="btn" href="#catalog">Browse catalog</a></div>');
    return;
  }
  if(page === 'credentials') {
    if(id === 'certificate' || id === 'sample') {
      renderPathCertificate(view, index, id === 'sample');
      return;
    }
    if(id === 'preview') {
      view.innerHTML = `<h1>Learning path badge preview</h1>
        <p class="muted">Sample learner view after passing all 12 courses and four capstones. Open any sample certificate to preview, print, or save it as a PDF.</p>
        ${renderPathBadges(learningPaths, true)}
        <a class="btn" href="#credentials">Back to my earned badges</a>`;
      return;
    }
    const items = courses.filter(passed);
    const industrialCredential = industrialEssentialsProgress().earned ? '<div class="sheet"><a class="text-link" href="industrial-ai/#credential">' + industrialEssentialsTitle + ' badge and certificate</a></div>' : '';
    view.innerHTML = '<h1>Badges and certificates</h1><h2>Learning path badges</h2>' + renderPathBadges() + industrialCredential + '<p><a class="text-link" href="#credentials/preview">Preview all four badges</a></p><div class="row"><h2>Standalone lesson certificates</h2></div><p class="muted">Pass every lesson check in a standalone course to earn its portfolio demo certificate.</p>' + (items.length ? '<div class="grid">' + items.map(c => `<article class="card"><div class="art">☆</div><h3>${c.title}</h3><p>Course completion certificate</p><button data-cert="${c.id}">Print certificate</button></article>`).join('') + '</div>' : '<div class="sheet">Your earned certificates will appear here.</div>');
    return;
  }
  if(page === 'course' && course) {
    const i = /^\d+$/.test(index) && course.lessons[Number(index)] ? Number(index) : 0;
    const [title, body, question, ...options] = course.lessons[i];
    const order = [0,1,2].map(n => (n + i + 1) % 3);
    const complete = done(course).includes(i);
    const step = i + 1 < course.lessons.length ? '<a class="btn" href="' + url(course,i+1) + '">Next lesson</a>' : '<a class="btn" href="#learning">My learning</a>';
    view.innerHTML = `<a href="#catalog">Course catalog</a><div class="row"><h1>${course.title}</h1></div><p class="muted">${course.summary}</p><div class="lesson-layout"><nav class="sheet" aria-label="Lessons">${course.lessons.map(([name],n) => `<a href="${url(course,n)}" ${n===i?'aria-current="page"':''}>${done(course).includes(n)?'✓ &nbsp;':''}${name}</a>`).join('')}</nav><article class="sheet"><div class="meta">Lesson ${i+1} of ${course.lessons.length}</div><h2>${title}</h2><p>${body}</p>${enrolled(course) ? `<h3>Knowledge check</h3><p>${question}</p><form id="quiz"><div class="answers">${order.map(n => `<label><input required type="radio" name="choice" value="${n}">${options[n]}</label>`).join('')}</div><button class="primary">Check answer</button></form><p id="result" role="status">${complete?'Lesson passed.':''}</p><div id="step">${complete?step:''}</div>` : '<button class="primary" id="enroll">Enroll in course</button>'}</article></div>`;
    const enroll = document.querySelector('#enroll');
    if(enroll) enroll.onclick = () => {state[id] = {done:[]}; save(); render();};
    const quiz = document.querySelector('#quiz');
    if(quiz) quiz.onsubmit = e => {
      e.preventDefault();
      const result = document.querySelector('#result');
      if(new FormData(quiz).get('choice') !== '0') {
        result.textContent = 'Try again. Review the lesson above and choose another answer.';
        return;
      }
      if(!done(course).includes(i)) done(course).push(i);
      const saved = save();
      render();
      document.querySelector('#result').textContent = (passed(course) ? 'Correct. Course complete! Your certificate is ready.' : 'Correct. Lesson passed.') + (saved ? '' : ' Browser storage is unavailable, so this progress lasts for this session.');
      if(passed(course)) document.querySelector('#step').insertAdjacentHTML('beforeend',' <a class="btn primary" href="#credentials">View certificate</a>');
    };
    return;
  }
  view.innerHTML = landingHome();
}
function moveToRoute() {
  const section = ['#paths','#roles'].find(hash => hash === location.hash);
  if (section) {
    document.querySelector(section + '-title')?.focus({preventScroll:true});
    document.querySelector(section)?.scrollIntoView();
  } else window.scrollTo(0,0);
}
window.addEventListener('hashchange', () => { render(); moveToRoute(); });
window.addEventListener('pageshow', event => { if (event.persisted) render(); });
render();
if (['#paths','#roles'].includes(location.hash)) moveToRoute();
const chat = document.querySelector('#chat');
const ask = document.querySelector('#ask');
const messages = document.querySelector('#messages');
function say(content, sender) {
  const p = document.createElement('p');
  p.className = sender;
  p.textContent = content;
  messages.append(p);
  messages.scrollTop = messages.scrollHeight;
}
function answer(question) {
  const q = question.toLowerCase();
  if (/progress|completed|how many/.test(q)) return `You’ve passed ${learningPaths.reduce((sum,path) => sum + academyPathProgress(path).passed, 0)} of 12 path courses. Open My learning for your next step, capstone results, and earned badges.`;
  if (/certificat/.test(q)) return 'Pass all three courses and the capstone in a learning path, then open Badges & certificates and select View certificate. Standalone lessons have their own certificates.';
  if (/enrol|resume/.test(q)) return 'Open the Course catalog, choose a course, and select Enroll in course. Use My learning to resume an enrolled course.';
  if (/first|recommend|start/.test(q)) return 'Start with SaaS Platform Foundations. Continue with REST APIs and Integrations, Data Import and Reporting, or Technical Troubleshooting based on your role.';
  const terms = value => value.toLowerCase().match(/[a-z]{3,}/g) ?? [];
  const ignored = new Set(['how','does','what','work','works','can','the','about','with','tell','explain']);
  const words = new Set(terms(q).filter(word => !ignored.has(word)));
  const ranked = courses.flatMap(c => c.lessons.map(([title, body]) => ({
    c,title,body,score:[...words].reduce((score,word) => score + (terms(title).includes(word)?3:0) + (terms(body).includes(word)?1:0),0)
  }))).sort((a,b) => b.score-a.score);
  if(ranked[0].score) {
    const {c,title,body} = ranked[0];
    return `${title} · ${c.title}\n\n${body}`;
  }
  const course = /webhook|event/.test(q) ? courses[1] : /api|integration/.test(q) ? courses[0] : /onboard|customer/.test(q) ? courses[2] : null;
  return course ? `${course.title}\n${course.summary}\nLessons: ${course.lessons.map(([title]) => title).join(', ')}.` : 'I can help with the academy’s courses, lesson topics, and your progress. Try asking about API retries, webhook delivery, or onboarding pilots.';
}
function send(value) {
  const question = value.trim();
  if(!question) return;
  say(question,'user');
  say(answer(question),'assistant');
}
document.querySelectorAll('[data-chat]').forEach(button => button.onclick = () => {chat.showModal();ask.elements[0].focus();});
document.querySelector('#close').onclick = () => chat.close();
document.querySelectorAll('[data-prompt]').forEach(button => button.onclick = () => send(button.dataset.prompt));
ask.onsubmit = e => {e.preventDefault();send(ask.elements[0].value);ask.reset();};
view.addEventListener('click', e => {
  const c = courses.find(course => course.id === e.target.dataset.cert);
  if(!c || !passed(c)) return;
  const cert = document.createElement('section');
  cert.className = 'print-certificate';
  cert.innerHTML = `<p>SaaS Fieldwork</p><h1>Certificate of Completion</h1><p>Technical Learner completed</p><h2>${c.title}</h2><p>Portfolio demonstration · All lesson checks passed</p>`;
  document.body.append(cert);
  window.print();
  cert.remove();
});
