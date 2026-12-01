'use strict';

const personaRoutes = [
  {id:'new-to-saas', label:'New to SaaS', outcome:'Explain how SaaS works and set up a customer workspace.', marker:'foundation',
    steps:['how-saas-works','workspace-permissions','customer-workspace-setup']},
  {id:'implementation', label:'Implementation Specialist', outcome:'Configure a pilot workspace, import customer data, and validate a report.', marker:'implementation',
    steps:['customer-workspace-setup','prepare-and-import-csv','field-mapping-duplicates','dashboard-validation']},
  {id:'integrations', label:'Integration Engineer', outcome:'Read customer records, handle pagination, configure a webhook, and investigate failures.', marker:'integrations',
    steps:['first-request','json-and-pagination','webhook-lab','integration-log-diagnosis']},
  {id:'technical-support', label:'Technical Support Specialist', outcome:'Reproduce a customer issue, trace the failure, and communicate a verified fix.', marker:'support',
    steps:['reproduce-customer-issue','integration-log-diagnosis','verify-and-communicate-fix']}
];

const eventFormats = new Map([
  ['labs', {name:'Guided lab', filter:'Scheduled labs'}],
  ['webinars', {name:'Webinar', filter:'Webinars'}],
  ['live', {name:'Office hours', filter:'Live Q&A'}]
]);

// Add organizer-confirmed sessions here with an ISO start time and duration.
const confirmedEvents = [];
const sampleEvents = [
  {
    format:'labs', title:'Fix a failed customer import',
    start:'2026-12-08T18:30:00+05:30', duration:45,
    summary:'Read a failed import report, repair a sample CSV, and validate the corrected rows.',
    agenda:['Read the import contract and locate the first validation error.','Correct quoting and date formats in the sample.','Compare accepted and rejected records after the dry run.'],
    course:'prepare-and-import-csv'
  },
  {
    format:'webinars', title:'Follow an API request from browser to service',
    start:'2026-12-10T18:30:00+05:30', duration:40,
    summary:'Walk through a RelayDesk request, read the response, and see how a request ID helps with troubleshooting.',
    agenda:['Locate the method, resource, and authorization header.','Compare successful and failed responses.','Use a request ID to describe a problem clearly.'],
    course:'first-request'
  },
  {
    format:'live', title:'Technical troubleshooting office hours',
    start:'2026-12-15T18:30:00+05:30', duration:30,
    summary:'Bring a sample integration issue and work through what to check, record, and tell the customer.',
    agenda:['Review the information a support ticket needs.','Follow the job and request IDs through sample logs.','Compare a draft customer update with the verified result.'],
    course:'integration-log-diagnosis'
  }
];
const eventDay = new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata', day:'numeric'});
const eventMonth = new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata', month:'short'});
const eventTime = new Intl.DateTimeFormat('en-IN', {timeZone:'Asia/Kolkata', hour:'numeric', minute:'2-digit', hour12:true});
const courseHref = id => 'integrations/?course=' + encodeURIComponent(id);
const pathHref = path => path.id === 'integrations' ? 'integrations/' : 'integrations/?path=' + encodeURIComponent(path.id);

function upcomingEvents() {
  return confirmedEvents.filter(item => Date.parse(item.start) + item.duration * 60_000 > Date.now())
    .sort((a,b) => Date.parse(a.start) - Date.parse(b.start));
}

function renderEventRows(items, example) {
  return `<div class="event-list">${items.map(item => {
    const start = new Date(item.start);
    const format = eventFormats.get(item.format).name;
    const dateLabel = eventDay.format(start) + ' ' + eventMonth.format(start);
    return `<article class="event-row">
      <time class="event-date" datetime="${start.toISOString()}" aria-label="${dateLabel}"><strong>${eventDay.format(start)}</strong><span>${eventMonth.format(start)}</span></time>
      <div class="event-body">
        <p class="event-meta">${format} <span aria-hidden="true">·</span> ${eventTime.format(start)} IST <span aria-hidden="true">·</span> ${item.duration} min</p>
        <h3>${item.title}</h3><p>${item.summary}</p>
        <details><summary>Session agenda</summary><ul>${item.agenda.map(point => '<li>' + point + '</li>').join('')}</ul></details>
        ${item.course ? `<a class="text-link" href="${courseHref(item.course)}">Try the related self-paced course</a>` : ''}
      </div>
      <span class="event-status">${example ? 'Sample' : 'Scheduled'}</span>
    </article>`;
  }).join('')}</div>`;
}

const pathOutcomes = {
  foundations:'Set up a customer workspace and assign permissions.',
  integrations:'Authenticate an API request and configure a webhook.',
  'data-and-reporting':'Import customer records and verify dashboard totals.',
  troubleshooting:'Use logs to diagnose a failed sync and confirm the fix.'
};

function dataEngineeringSeries(showProgress = false) {
  const progress = showProgress ? readAcademyRecord('fieldwork:data-engineering-paths:v1') : null;
  const links = ['Beginner','Intermediate','Advanced'].map(label => {
    const id = label.toLowerCase();
    const item = progress?.[id];
    const complete = item?.lab === true && item?.quiz === true && Array.isArray(item.checks) &&
      [0,1,2].every(index => item.checks.includes(index));
    const status = showProgress ? ' <span class="series-status">· ' + (complete ? 'Completed' : item ? 'In progress' : 'Not started') + '</span>' : '';
    return '<li><a class="text-link" href="data-engineering/?series=1&amp;level=' + id + '">' + label + status + '</a></li>';
  }).join('');
  return `<section class="academy-section academy-series" aria-labelledby="data-engineering-title">
      <div><h2 id="data-engineering-title">Data Engineering for SaaS</h2>
      <p>Learn to validate quiz data, build a repeatable batch job, and recover a live dashboard.</p></div>
      <ul aria-label="Data engineering levels">${links}</ul>
    </section>`;
}

function landingHome() {
  return `<div class="landing academy-landing">
    <section class="academy-intro" aria-labelledby="academy-title">
      <div>
        <h1 id="academy-title">Learn SaaS by doing</h1>
        <p>Practice the work behind a SaaS rollout, from setting up a customer workspace to diagnosing a failed sync.</p>
        <div class="academy-actions">
          <a class="btn primary" href="integrations/?path=foundations">Start with SaaS Foundations</a>
          <a class="text-link" href="#learning">My learning</a>
        </div>
      </div>
      <img class="academy-hero-image"
        src="images/saas-dashboard-hero.webp"
        srcset="images/saas-dashboard-hero-small.webp 640w, images/saas-dashboard-hero.webp 1100w"
        sizes="(max-width: 720px) 92vw, (max-width: 1240px) 43vw, 500px"
        width="1100" height="733" fetchpriority="high"
        alt="Laptop displaying an illustrative SaaS dashboard with customer records.">
    </section>
    <section id="paths" class="academy-section" aria-labelledby="paths-title">
      <div class="academy-section-head">
        <div><h2 id="paths-title" tabindex="-1">Learning paths</h2>
        <p>Choose a skill to practice. Each path includes three courses and a capstone.</p></div>
        <a class="text-link" href="#catalog">Full course catalog</a>
      </div>
      <ul class="academy-path-list" role="list">${learningPaths.map(path => `<li>
        <a href="${pathHref(path)}"><h3>${path.title}</h3><p>${pathOutcomes[path.id] ?? path.summary}</p></a>
      </li>`).join('')}</ul>
    </section>
    ${dataEngineeringSeries()}
    <section id="roles" class="academy-section academy-roles" aria-labelledby="roles-title">
      <h2 id="roles-title" tabindex="-1">Browse by role</h2>
      <p class="role-intro">Follow a recommended course sequence for your work.</p>
      <ul role="list">${personaRoutes.map(role => `<li><a class="text-link" href="#persona/${role.id}">${role.label}</a></li>`).join('')}</ul>
    </section>
  </div>`;
}

function personaPage(id) {
  const role = personaRoutes.find(item => item.id === id);
  if (!role) return '<h1>Find a learning route</h1><p>Choose a role to see its recommended courses.</p><a class="btn" href="#roles">Browse roles</a>';
  const entries = role.steps.map(courseId => {
    const path = learningPaths.find(item => item.courses.some(course => course.id === courseId));
    return {path, course:path.courses.find(item => item.id === courseId)};
  });
  return `<div class="landing subpage">
    <a class="text-link" href="#roles">All roles</a>
    <section class="subpage-intro ${role.marker}"><p class="landing-kicker">Role-based learning route</p><h1>${role.label}</h1><p>${role.outcome}</p><p>${entries.length} courses · Beginner · 15–20 minutes each</p></section>
    <h2>Recommended course order</h2>
    <ol class="route-list">${entries.map(({course,path}) => `<li><div><p class="event-meta">${path.title} · ${courseProgressLabel(course)}</p><h3>${course.title}</h3><p>${course.goal}</p></div><a class="btn" href="${courseOverviewHref(course.id)}" aria-label="View ${course.title}">Course details</a></li>`).join('')}</ol>
    <a class="text-link" href="#events">Explore live learning</a>
  </div>`;
}

function eventsPage(id) {
  const filter = eventFormats.has(id) ? id : '';
  const matches = items => items.filter(item => !filter || item.format === filter);
  const listed = matches(upcomingEvents());
  const samples = matches(sampleEvents);
  return `<div class="landing subpage">
    <a class="text-link" href="#home">Academy home</a>
    <section class="subpage-intro"><p class="landing-kicker">Live learning</p><h1>Event calendar</h1><p>Explore guided labs, webinars, and live Q&A. Times are shown in India Standard Time (IST).</p></section>
    <nav class="event-filters" aria-label="Event type">
      <a class="btn" href="#events" ${!filter ? 'aria-current="page"' : ''}>All events</a>
      ${[...eventFormats].map(([key,format]) => `<a class="btn" href="#events/${key}" ${filter === key ? 'aria-current="page"' : ''}>${format.filter}</a>`).join('')}
    </nav>
    ${listed.length ? '<h2>Confirmed sessions</h2>' + renderEventRows(listed,false) : '<p class="event-notice">No confirmed upcoming sessions in this view.</p>'}
    ${samples.length ? '<h2>Sample schedule</h2><p>These example dates and agendas are for the portfolio preview.</p>' + renderEventRows(samples,true) : ''}
  </div>`;
}
