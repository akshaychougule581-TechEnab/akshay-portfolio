'use strict';

const skillsByCourse = {
  'how-saas-works':'Request lifecycle · workspace boundaries',
  'workspace-permissions':'Access testing · least privilege',
  'customer-workspace-setup':'Pilot configuration · acceptance testing',
  'first-request':'GET requests · bearer authentication',
  'json-and-pagination':'JSON responses · filters · pagination',
  'webhook-lab':'Event subscriptions · repeat delivery handling',
  'prepare-and-import-csv':'CSV formatting · dry-run validation',
  'field-mapping-duplicates':'Field mapping · record identity',
  'dashboard-validation':'Metric design · data reconciliation',
  'reproduce-customer-issue':'Issue reproduction · evidence collection',
  'integration-log-diagnosis':'Log correlation · failure isolation',
  'verify-and-communicate-fix':'Fix verification · customer communication'
};

function courseOverviewHref(id) {
  return '#course-overview/' + encodeURIComponent(id);
}

function courseResumeHref(course) {
  return academyCourseStatus(course.id).resumeScorm ? '#scorm/' + course.id : courseHref(course.id);
}

function courseProgressLabel(course) {
  const status = academyCourseStatus(course.id);
  return status.completed ? 'Passed' : status.started ? 'In progress' : 'Ready to start';
}

function renderCourseOverview(id) {
  const path = learningPaths.find(item => item.courses.some(course => course.id === id));
  if (!path) return '<h1>Course catalog</h1><p>Choose a course from the catalog.</p><a class="btn primary" href="#catalog">Browse courses</a>';
  const index = path.courses.findIndex(course => course.id === id);
  const course = path.courses[index];
  const following = path.courses[index + 1];
  const status = academyCourseStatus(id);
  return `<div class="academy-learning">
    <a class="text-link" href="${pathHref(path)}">${path.title}</a>
    <section class="learning-intro">
      <p class="meta">Course ${index + 1} of ${path.courses.length} · Beginner · ${course.minutes ?? '15–20 min'}</p>
      <h1>${course.title}</h1><p>${course.goal}</p>
      <div class="learning-actions"><a class="btn primary" href="${courseResumeHref(course)}">${status.completed ? 'Review course' : status.started ? 'Resume course' : 'Start course'}</a>
      <a class="text-link" href="#scorm/${id}">Open SCORM player</a></div>
    </section>
    <section class="learning-panel"><h2>What you’ll learn</h2>
      <p class="meta">${skillsByCourse[id]}</p>
      <ul class="outcomes-list">${course.topics.map(([title,description]) => `<li><strong>${title}</strong><p>${description}</p></li>`).join('')}</ul>
    </section>
    <section class="learning-panel"><h2>Practice and assessment</h2><p>${course.scenario}</p><p>Complete the practice lab, then score at least 80% on the scenario assessment.</p>
    <a class="text-link" href="${following ? courseOverviewHref(following.id) : '#capstone/' + path.id}">${following ? 'Next course: ' + following.title : 'Next: ' + capstones[path.id].title}</a></section>
  </div>`;
}

function nextPathAction(path) {
  const course = path.courses.find(item => !academyCourseStatus(item.id).completed);
  if (course) {
    const status = academyCourseStatus(course.id);
    return {
      label:status.started ? 'Resume course' : 'Start next course',
      title:course.title,
      href:status.started ? courseResumeHref(course) : courseOverviewHref(course.id)
    };
  }
  if (!academyCapstonePassed(path.id)) {
    return {label:'Start capstone', title:capstones[path.id].title, href:'#capstone/' + path.id};
  }
  return {label:'View badge', title:path.title + ' badge', href:'#credentials'};
}

function renderAcademyProgress() {
  const totals = learningPaths.reduce((result,path) => {
    const progress = academyPathProgress(path);
    result.courses += progress.passed;
    result.capstones += Number(progress.capstone);
    result.badges += Number(progress.badge);
    return result;
  }, {courses:0, capstones:0, badges:0});
  const courseStates = learningPaths.flatMap(path => path.courses.map(course => ({course, ...academyCourseStatus(course.id)})));
  const active = courseStates.find(item => item.started && !item.completed);
  const nextPath = learningPaths.find(path => !academyPathProgress(path).badge);
  const suggestion = active
    ? {label:'Resume course', title:active.course.title, href:courseResumeHref(active.course)}
    : nextPath ? nextPathAction(nextPath) : null;
  return `<div class="academy-learning">
    <div><h1>My learning</h1><p class="learner-name">Technical Learner <span>· Portfolio workspace</span></p><p class="muted">Progress from course demos and the academy’s SCORM player is saved in this browser.</p></div>
    <div class="stats" aria-label="Academy progress">
      <div class="stat"><span>Courses passed</span><strong>${totals.courses} / ${courseStates.length}</strong></div>
      <div class="stat"><span>Capstones passed</span><strong>${totals.capstones} / ${learningPaths.length}</strong></div>
      <div class="stat"><span>Badges earned</span><strong>${totals.badges} / ${learningPaths.length}</strong></div>
    </div>
    ${suggestion ? `<section class="next-lesson"><div><p class="meta">Up next</p><h2>${suggestion.title}</h2></div><a class="btn primary" href="${suggestion.href}">${suggestion.label}</a></section>` :
      '<section class="next-lesson"><h2>All four SaaS rollout paths completed</h2><a class="btn primary" href="#credentials">View your badges</a></section>'}
    <section class="path-progress-panel"><h2>Learning path progress</h2>
      ${learningPaths.map(path => {
        const progress = academyPathProgress(path);
        const action = nextPathAction(path);
        return `<article class="learning-panel dashboard-path">
          <div><h3><a class="text-link" href="${pathHref(path)}">${path.title}</a></h3>
          <p>${progress.passed} of ${path.courses.length} courses passed · Capstone ${progress.capstone ? 'passed' : 'pending'}</p>
          <progress aria-label="${path.title} progress" value="${progress.passed + Number(progress.capstone)}" max="${path.courses.length + 1}"></progress></div>
          <a class="btn" href="${action.href}" aria-label="${action.label}: ${action.title}">${action.label}</a></article>`;
      }).join('')}
      ${industrialEssentialsPanel()}
    </section>
  </div>`;
}

const pathBadgeSymbols = {
  foundations: '◇',
  integrations: '{ }',
  'data-and-reporting': '▥',
  troubleshooting: '⌕'
};

function renderPathBadges(paths = learningPaths.filter(path => academyPathProgress(path).badge), isSample = false) {
  if (!paths.length) return '<p class="muted">Pass all three courses and the capstone in a learning path to earn its SaaS Fieldwork badge.</p>';
  return `<div class="badge-grid">${paths.map(path => `
    <article class="path-badge" data-path-badge="${path.id}">
      <div class="path-badge-emblem">
        <div class="path-badge-shield" aria-hidden="true"></div>
        <div class="path-badge-issuer">SaaS Fieldwork</div>
        <span class="path-badge-symbol" aria-hidden="true">${pathBadgeSymbols[path.id] ?? '◇'}</span>
        <h3 class="path-badge-ribbon">${path.title}</h3>
        <span class="path-badge-star" aria-hidden="true">★</span>
      </div>
      <p>3 courses and capstone passed</p>
      <a class="text-link" href="#credentials/${isSample ? 'sample' : 'certificate'}/${path.id}" aria-label="View ${isSample ? 'sample ' : ''}certificate for ${path.title}">View ${isSample ? 'sample ' : ''}certificate</a>
      <a class="text-link" href="#capstone/${path.id}" aria-label="Review capstone for ${path.title}">Review capstone</a>
    </article>`).join('')}</div>`;
}

function renderPathCertificate(view, pathId, isSample) {
  const path = learningPaths.find(item => item.id === pathId);
  const back = isSample ? '#credentials/preview' : '#credentials';
  if (!path || (!isSample && !academyPathProgress(path).badge)) {
    view.innerHTML = `<h1>Certificate unavailable</h1>
      <p class="muted">${path ? 'Pass all three courses and the capstone for this path to unlock your certificate.' : 'Choose a learning path from the badges page.'}</p>
      <a class="btn" href="${back}">Back to learning path badges</a>`;
    return;
  }

  const defaultName = isSample ? 'Sample Learner' : 'Technical Learner';
  view.innerHTML = `<div class="certificate-toolbar">
      <a class="text-link" href="${back}">Back to ${isSample ? 'badge preview' : 'my earned badges'}</a>
      <label for="certificate-name">Name on certificate
        <input id="certificate-name" type="text" autocomplete="name" maxlength="80" value="${defaultName}">
      </label>
      <button class="primary" type="button" id="print-path-certificate">Print or save as PDF</button>
    </div>
    <article id="path-certificate" class="path-certificate" aria-labelledby="certificate-title">
      <p class="certificate-issuer"><span aria-hidden="true">◈</span> SaaS Fieldwork</p>
      <p class="certificate-type">${isSample ? 'Sample certificate · Demonstration only' : 'Learning path certificate'}</p>
      <h1 id="certificate-title">Certificate of Completion</h1>
      <p>This certifies that</p>
      <p class="certificate-recipient" id="certificate-recipient">${defaultName}</p>
      <p>completed the learning path</p>
      <h2>${path.title}</h2>
      <p class="certificate-requirements">${path.courses.length} courses and the applied capstone passed</p>
    </article>`;
  const name = view.querySelector('#certificate-name');
  const recipient = view.querySelector('#certificate-recipient');
  name.addEventListener('input', () => { recipient.textContent = name.value.trim() || defaultName; });
  view.querySelector('#print-path-certificate').addEventListener('click', () => window.print());
}

function renderCourseFinder() {
  return `<section class="academy-learning finder" aria-labelledby="finder-title">
    <h2 id="finder-title">Find a course</h2>
    <div class="finder-controls">
      <label>Search skills or courses<input type="search" id="academy-course-query" placeholder="e.g. pagination"></label>
      <label>Role<select id="academy-course-role"><option value="">All roles</option>${personaRoutes.map(role => `<option value="${role.id}">${role.label}</option>`).join('')}</select></label>
      <label>Learning path<select id="academy-course-path"><option value="">All learning paths</option>${learningPaths.map(path => `<option value="${path.id}">${path.title}</option>`).join('')}</select></label>
    </div>
    <p id="academy-course-count" class="muted" role="status"></p><ul id="academy-course-results" class="finder-results" role="list"></ul>
  </section>`;
}

function bindCourseFinder(view) {
  const finder = view.querySelector('.finder');
  const [query, roleInput, pathInput] = finder.querySelectorAll('input,select');
  const resultList = finder.querySelector('#academy-course-results');
  const countLine = finder.querySelector('#academy-course-count');
  const filter = () => {
    const role = personaRoutes.find(item => item.id === roleInput.value);
    const search = query.value.trim().toLowerCase();
    const matches = learningPaths.filter(path => !pathInput.value || path.id === pathInput.value)
      .flatMap(path => path.courses.map(course => ({course,path})))
      .filter(({course,path}) => (!role || role.steps.includes(course.id)) &&
        [course.title,course.goal,skillsByCourse[course.id],path.title].join(' ').toLowerCase().includes(search));
    countLine.textContent = matches.length ? matches.length + (matches.length === 1 ? ' course' : ' courses') : 'No courses match these filters.';
    resultList.innerHTML = matches.map(({course,path}) => `<li><div><a class="text-link" href="${courseOverviewHref(course.id)}">${course.title}</a><small>${path.title} · ${course.minutes ?? '15–20 min'}</small></div>
      <span>${courseProgressLabel(course)}</span></li>`).join('');
  };
  query.addEventListener('input',filter);
  roleInput.addEventListener('change',filter);
  pathInput.addEventListener('change',filter);
  filter();
}
