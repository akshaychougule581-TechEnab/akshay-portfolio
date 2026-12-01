'use strict';

// A public portfolio simulation. These credentials do not protect data or server resources.
const paths = [
  curriculum[0],
  {id:'integrations', title:'REST APIs and Integrations', courses:lessons},
  ...curriculum.slice(1)
];
const pathById = new Map(paths.map(path => [path.id,path]));
const courseById = new Map(paths.flatMap(path => path.courses.map(course => [course.id, {...course,pathId:path.id}])));
const stages = ['Not started','In progress','Passed'];
const demoLearners = [
  ['Aarav Rao','New to SaaS','foundations',[2,2,2]],
  ['Meera Shah','Implementation Specialist','foundations',[2,1,0]],
  ['Ishaan Menon','New to SaaS','foundations',[0,0,0]],
  ['Nisha Kulkarni','Integration Engineer','integrations',[2,2,2]],
  ['Kabir Sethi','Integration Engineer','integrations',[2,2,1]],
  ['Riya Desai','Implementation Specialist','data-and-reporting',[2,2,2]],
  ['Dev Patel','Implementation Specialist','data-and-reporting',[2,1,0]],
  ['Ananya Das','Implementation Specialist','data-and-reporting',[0,0,0]],
  ['Kavya Iyer','Technical Support Specialist','troubleshooting',[2,2,2]],
  ['Arjun Nair','Technical Support Specialist','troubleshooting',[2,1,0]]
].map(([name,role,pathId,progress],id) => ({id,name,role,pathId,progress}));
const sessionKey = 'saas-fieldwork:demo-admin-session';
const recordsKey = 'saas-fieldwork:demo-enrollments:v1';
const get = id => document.getElementById(id);
const login = get('admin-login');
const dashboard = get('dashboard');
const manage = get('manage-panel');
const search = get('learner-search');
const filter = get('path-filter');
const statusFilter = get('status-filter');
const reportPath = get('report-path');
const enroll = get('enroll-form');
const enrollPath = get('path-enroll-form');
let signedIn = false;
let stored = {};
let selected = null;
let manageTrigger = null;
try { signedIn = sessionStorage.getItem(sessionKey) === 'on'; } catch {}
try { stored = JSON.parse(localStorage.getItem(recordsKey)) || {}; } catch {}

const records = demoLearners.map(learner => {
  const courses = new Map(pathById.get(learner.pathId).courses.map((course,index) => [course.id,learner.progress[index]]));
  for (const [id,stage] of Object.entries(stored[learner.id] || {})) {
    if (courseById.has(id) && Number.isInteger(stage) && stages[stage]) courses.set(id,stage);
  }
  return {...learner,courses};
});

function storageMessage(message) {
  try {
    localStorage.setItem(recordsKey,JSON.stringify(records.map(learner => Object.fromEntries(learner.courses))));
    return message;
  } catch { return message + ' Browser storage is unavailable, so the change lasts only until reload.'; }
}

function setSession(active) {
  signedIn = active;
  try {
    if (active) sessionStorage.setItem(sessionKey,'on');
    else sessionStorage.removeItem(sessionKey);
  } catch {}
  showSession(true);
}

function showSession(focus = false) {
  get('login-panel').hidden = signedIn;
  dashboard.hidden = !signedIn;
  manage.hidden = true;
  selected = null;
  manageTrigger = null;
  if (signedIn) {
    renderRoster();
    renderReport();
    if (focus) get('dashboard-title').focus();
  } else {
    login.reset();
    get('login-error').textContent = '';
    if (focus) login.elements.username.focus();
  }
}

function renderRoster() {
  get('learners-count').textContent = records.length;
  get('enrollments-count').textContent = records.reduce((sum,learner) => sum + learner.courses.size,0);
  get('completed-count').textContent = records.reduce((sum,learner) => sum + [...learner.courses.values()].filter(stage => stage === 2).length,0);
  const query = search.value.trim().toLowerCase();
  const matching = records.filter(learner => [learner.name,learner.role].join(' ').toLowerCase().includes(query) &&
    [...learner.courses].some(([id, stage]) =>
      (!filter.value || courseById.get(id).pathId === filter.value) &&
      (statusFilter.value === '' || stage === Number(statusFilter.value))));
  get('result-count').textContent = matching.length + ' of ' + records.length + ' learners shown';
  get('roster').innerHTML = matching.map(learner => {
    const passes = [...learner.courses.values()].filter(stage => stage === 2).length;
    return `<tr><td><strong>${learner.name}</strong></td><td>${learner.role}</td><td>${passes} of ${learner.courses.size}</td>
      <td><button class="secondary" data-learner="${learner.id}" aria-label="Manage ${learner.name}">Manage</button></td></tr>`;
  }).join('') || '<tr><td colspan="4">No learners match these filters.</td></tr>';
}

function renderEnrollments() {
  get('manage-title').textContent = selected.name + ' · Course enrollments';
  get('course-list').innerHTML = [...selected.courses].map(([id,stage]) =>
    `<li><span>${courseById.get(id).title}</span><select data-course="${id}" aria-label="Status for ${courseById.get(id).title}">${stages.map((label,index) =>
      `<option value="${index}" ${index === stage ? 'selected' : ''}>${label}</option>`).join('')}</select></li>`).join('');
  const remaining = [...courseById.values()].filter(course => !selected.courses.has(course.id));
  enroll.elements.course.replaceChildren(new Option('Choose a course',''), ...remaining.map(course => new Option(course.title,course.id)));
  enroll.querySelector('button').disabled = remaining.length === 0;
  const availablePaths = paths.filter(path => path.courses.some(course => !selected.courses.has(course.id)));
  enrollPath.elements.path.replaceChildren(new Option('Choose a path',''), ...availablePaths.map(path => new Option(path.title,path.id)));
  enrollPath.querySelector('button').disabled = availablePaths.length === 0;
}

function reportCourses() {
  return [...courseById.values()].filter(course => !reportPath.value || course.pathId === reportPath.value);
}

function renderReport() {
  get('report-rows').innerHTML = reportCourses().map(course => {
    const counts = stages.map((_, stage) => records.filter(learner => learner.courses.get(course.id) === stage).length);
    const total = counts.reduce((sum, count) => sum + count, 0);
    return `<tr><th scope="row">${course.title}</th><td>${total}</td>${counts.map(count => `<td>${count}</td>`).join('')}</tr>`;
  }).join('');
}

get('export-report').onclick = () => {
  if (!signedIn) return;
  const rows = [['Learner', 'Role', 'Learning path', 'Course', 'Status']];
  for (const course of reportCourses()) {
    for (const learner of records) {
      if (learner.courses.has(course.id)) {
        rows.push([learner.name, learner.role, pathById.get(course.pathId).title, course.title, stages[learner.courses.get(course.id)]]);
      }
    }
  }
  const csv = rows.map(row => row.map(value => '"' + value.replaceAll('"', '""') + '"').join(',')).join('\r\n');
  const href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = href;
  link.download = 'fieldwork-enrollments.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
};

login.onsubmit = event => {
  event.preventDefault();
  if (login.elements.username.value.trim().toLowerCase() === 'admin' && login.elements.password.value === 'fieldwork-demo') setSession(true);
  else get('login-error').textContent = 'Use the demo username and password shown above.';
};
get('logout').onclick = () => setSession(false);
get('roster').onclick = event => {
  const button = event.target.closest('[data-learner]');
  if (!signedIn || !button) return;
  selected = records[Number(button.dataset.learner)];
  manageTrigger = selected.id;
  get('save-feedback').textContent = '';
  renderEnrollments();
  manage.hidden = false;
  get('manage-title').focus();
};
get('close-manage').onclick = () => {
  manage.hidden = true;
  selected = null;
  const trigger = get('roster').querySelector('[data-learner="' + manageTrigger + '"]');
  (trigger || search).focus();
};
get('course-list').onchange = event => {
  const id = event.target.dataset.course;
  const stage = Number(event.target.value);
  if (!signedIn || !selected?.courses.has(id) || !stages[stage]) return;
  selected.courses.set(id,stage);
  get('save-feedback').textContent = storageMessage('Course status updated.');
  renderRoster();
  renderReport();
};
enroll.onsubmit = event => {
  event.preventDefault();
  const id = enroll.elements.course.value;
  if (!signedIn || !selected || !courseById.has(id) || selected.courses.has(id)) return;
  selected.courses.set(id,0);
  renderEnrollments();
  renderRoster();
  renderReport();
  get('save-feedback').textContent = storageMessage('Learner enrolled in ' + courseById.get(id).title + '.');
};
enrollPath.onsubmit = event => {
  event.preventDefault();
  const path = pathById.get(enrollPath.elements.path.value);
  if (!signedIn || !selected || !path) return;
  const missing = path.courses.filter(course => !selected.courses.has(course.id));
  if (!missing.length) return;
  missing.forEach(course => selected.courses.set(course.id, 0));
  renderEnrollments();
  renderRoster();
  renderReport();
  get('save-feedback').textContent = storageMessage('Assigned ' + path.title + '. Added ' + missing.length + (missing.length === 1 ? ' course.' : ' courses.'));
};
filter.replaceChildren(new Option('All paths',''),...paths.map(path => new Option(path.title,path.id)));
reportPath.replaceChildren(new Option('All paths',''),...paths.map(path => new Option(path.title,path.id)));
statusFilter.append(...stages.map((label, index) => new Option(label, String(index))));
get('admin-catalog').innerHTML = paths.map(path => `<article><h4>${path.title}</h4><ul>${path.courses.map(course =>
  `<li><a href="./#course-overview/${course.id}">${course.title}</a></li>`).join('')}</ul></article>`).join('');
search.oninput = renderRoster;
filter.onchange = renderRoster;
statusFilter.onchange = renderRoster;
reportPath.onchange = renderReport;
showSession();
window.addEventListener('pageshow',event => {
  if (!event.persisted) return;
  try { signedIn = sessionStorage.getItem(sessionKey) === 'on'; } catch {}
  showSession();
});
