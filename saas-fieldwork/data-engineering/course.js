'use strict';

const main = document.getElementById('content');
const level = new URLSearchParams(location.search).get('level');
const path = Object.hasOwn(paths, level) ? paths[level] : null;
const progressKey = 'fieldwork:data-engineering-paths:v1';

function readProgress() {
  try { return JSON.parse(localStorage.getItem(progressKey)) || {}; } catch { return {}; }
}

function isComplete(progress) {
  return progress?.lab === true && progress?.quiz === true && Array.isArray(progress.checks) && [0,1,2].every(index => progress.checks.includes(index));
}

function pathUrl(id) {
  return '?series=2&level=' + id;
}

function renderSeries() {
  const all = readProgress();
  main.innerHTML = '<section class="hero"><p class="eyebrow">Three learning paths</p><h1>Data Engineering for SaaS</h1>' +
    '<p>Help a bootcamp instructor see which quiz questions need reteaching. Start with data quality, then build a repeatable batch job and recover a live report.</p></section>' +
    '<section class="series-paths" aria-label="Choose a learning path">' + Object.entries(paths).map(([id, item]) => {
      const saved = all[id];
      return '<article class="path-card"><p class="eyebrow">' + item.label + ' · ' + item.time + '</p><h2>' + item.title +
        '</h2><p>' + item.summary + '</p><p class="small">3 lessons · 2 videos · 1 simulation · final quiz</p>' +
        '<a class="button" href="' + pathUrl(id) + '">' + (isComplete(saved) ? 'Review ' : saved ? 'Continue ' : 'Start ') + item.label.toLowerCase() +
        '</a><a class="text-link" href="' + pathUrl(id) + '#watch" aria-label="Watch ' + item.label.toLowerCase() + ' instructor video">Watch instructor video</a></article>';
    }).join('') + '</section>';
}

function checkMarkup(question, index) {
  const [prompt, options] = question;
  return '<div class="checkpoint" data-check="' + index + '"><h3>Your turn</h3><p>' + prompt + '</p><div class="button-row">' +
    options.map((option, choice) => '<button class="secondary" type="button" data-choice="' + choice + '" aria-pressed="false">' + option + '</button>').join('') +
    '</div><p class="check-feedback" role="status"></p></div>';
}

function conceptMarkup(concept, index) {
  const question = checkMarkup(concept.questions[0], index);
  const explanation = (concept.table ? dataTable(concept.table.headers, concept.table.rows, concept.title) : '') +
    (concept.detail ? '<p class="concept-detail">' + concept.detail + '</p>' : '') +
    (concept.code ? '<pre><code>' + concept.code + '</code></pre>' : '');
  const firstScenario = level === 'beginner' && index === 0;
  return '<section id="lesson-' + (index + 1) + '"><p class="eyebrow">Lesson ' + (index + 1) + ' of 3</p><h2>' + concept.title +
    '</h2><p>' + concept.intro + '</p>' + (firstScenario ? question +
      '<div class="scenario-explanation" hidden>' + explanation + '</div>' : explanation + question) + '</section>';
}

function videoMarkup([id, title, version, poster]) {
  const suffix = version ? '?v=' + version : '';
  return '<article class="video-lesson"><h3>' + title + '</h3><video controls preload="metadata" playsinline aria-label="' +
    title + '"' + (poster ? ' poster="media/' + poster + '"' : '') + '><source src="media/' + id + '.mp4' + suffix +
    '" type="video/mp4"><track kind="captions" src="media/' + id + '.vtt' + suffix +
    '" srclang="en" label="English"></video><details><summary>Read the transcript</summary>' +
    narration[id].map(line => '<p>' + line + '</p>').join('') + '</details></article>';
}

function quizMarkup(questions) {
  return '<form id="assessment">' + questions.map(([prompt, options], index) =>
    '<fieldset><legend>' + (index + 1) + '. ' + prompt + '</legend>' + options.map((option, choice) =>
    '<label><input type="radio" name="q' + index + '" value="' + choice + '" required> ' + option + '</label>'
    ).join('') + '<p id="feedback-' + index + '" hidden></p></fieldset>'
  ).join('') + '<button type="submit">Check my answers</button></form><p id="score" role="status"></p>';
}

function renderPath() {
  document.title = path.title + ' | SaaS Fieldwork';
  const saved = readProgress()[level] || {};
  const progress = {
    checks:Array.isArray(saved.checks) ? saved.checks : [],
    lab:saved.lab === true,
    quiz:saved.quiz === true
  };
  main.innerHTML = '<section class="hero"><p class="eyebrow">Data Engineering for SaaS · ' + path.label + ' · ' + path.time +
    '</p><h1>' + path.title + '</h1><p>' + path.summary + '</p><div class="button-row"><a class="button" href="#lesson-1">Start the lessons</a>' +
    '<a class="hero-link" href="#watch">Watch instructor video</a></div></section>' +
    '<nav class="lesson-nav" aria-label="Learning path sections"><a href="#lesson-1">Lessons</a><a href="#demo">Worked demo</a>' +
    '<a href="#lab">Simulation</a><a href="#quiz">Final quiz</a><a href="./?series=2">All levels</a></nav>' +
    conceptMarkup(path.concepts[0], 0) +
    '<section id="watch" aria-labelledby="instructor-heading"><p class="eyebrow">AI instructor</p><h2 id="instructor-heading">Watch the instructor</h2>' +
    videoMarkup(path.videos[0]) + '</section>' +
    path.concepts.slice(1).map((concept, index) => conceptMarkup(concept, index + 1)).join('') +
    '<section id="demo" aria-labelledby="demo-heading"><h2 id="demo-heading">See a worked example</h2>' +
    videoMarkup(path.videos[1]) + '</section>' +
    '<section id="lab"><p class="eyebrow">Capstone simulation</p><h2>' + path.labTitle + '</h2><p>' + path.labIntro +
    '</p><ol class="pipeline-flow" aria-label="Data flow">' +
    path.flow.map(step => '<li>' + step + '</li>').join('') + '</ol><div id="simulation"></div></section>' +
    '<section id="quiz"><p class="eyebrow">Assessment</p><h2>Check your understanding</h2><p>Answer the three lesson checks, complete the simulation, and score at least 3 out of 4 on this quiz.</p>' +
    quizMarkup(path.quiz) + '</section>' +
    '<section id="progress"><h2>Path progress</h2><p id="progress-status" role="status"></p>' +
    '<div id="credential" hidden><span class="path-badge">✓ ' + path.label + ' path completed</span>' +
    '<div class="button-row"><label>Your name <input id="certificate-name" maxlength="80" autocomplete="name"></label><button id="print-certificate" type="button">Print certificate</button></div>' +
    '</div><a class="text-link" href="./?series=2">Browse the other levels</a></section>' +
    (path.sources ? '<section class="sources"><h2>Further reading</h2>' + path.sources.map(([label, url]) => '<a href="' + url + '">' + label + '</a>').join('') + '</section>' : '');

  function updateProgress(save = false) {
    if (save) {
      const all = readProgress();
      const latest = all[level];
      if (latest) {
        if (Array.isArray(latest.checks)) progress.checks = [...new Set([...progress.checks, ...latest.checks])];
        progress.lab ||= latest.lab === true;
        progress.quiz ||= latest.quiz === true;
      }
      try { localStorage.setItem(progressKey, JSON.stringify({...all, [level]:progress})); } catch {}
    }
    const complete = isComplete(progress);
    const total = [0,1,2].filter(index => progress.checks.includes(index)).length;
    document.getElementById('progress-status').textContent = complete ? 'Learning path complete.' :
      total + ' of 3 lesson checks · Simulation ' + (progress.lab ? 'complete' : 'pending') + ' · Quiz ' + (progress.quiz ? 'passed' : 'pending');
    document.getElementById('credential').hidden = !complete;
  }

  document.querySelectorAll('[data-check]').forEach(box => {
    const index = Number(box.dataset.check);
    const [, , correct, feedback] = path.concepts[index].questions[0];
    const buttons = [...box.querySelectorAll('[data-choice]')];
    const explanation = box.nextElementSibling?.classList.contains('scenario-explanation') ? box.nextElementSibling : null;
    function reflect(choice) {
      for (const button of buttons) button.setAttribute('aria-pressed', String(Number(button.dataset.choice) === choice));
      box.querySelector('[role="status"]').textContent = (choice === correct ? 'Correct. ' : 'Review this. ') + feedback;
      if (explanation) explanation.hidden = false;
    }
    if (progress.checks.includes(index)) reflect(correct);
    box.onclick = event => {
      const button = event.target.closest('[data-choice]');
      if (!button) return;
      const choice = Number(button.dataset.choice);
      reflect(choice);
      if (choice === correct && !progress.checks.includes(index)) {
        progress.checks.push(index);
        updateProgress(true);
      }
    };
  });

  mountLab(level, document.getElementById('simulation'), () => {
    progress.lab = true;
    updateProgress(true);
  });

  document.getElementById('assessment').onsubmit = event => {
    event.preventDefault();
    const answers = new FormData(event.currentTarget);
    let score = 0;
    path.quiz.forEach(([, , answer, feedback], index) => {
      const correct = Number(answers.get('q' + index)) === answer;
      score += Number(correct);
      const message = document.getElementById('feedback-' + index);
      message.hidden = false;
      message.textContent = (correct ? 'Correct. ' : 'Review this. ') + feedback;
    });
    if (score >= 3) progress.quiz = true;
    document.getElementById('score').textContent = 'Score: ' + score + ' / 4. ' +
      (score >= 3 ? 'Quiz passed. See Path progress for the completion status.' : 'Review the feedback and try again.');
    updateProgress(true);
  };

  document.getElementById('print-certificate').onclick = () => {
    if (!isComplete(progress)) return;
    const certificate = document.createElement('article');
    certificate.className = 'print-certificate';
    const recipient = document.getElementById('certificate-name').value.trim() || 'Learner';
    certificate.innerHTML = '<p>SaaS Fieldwork</p><h1>Certificate of Completion</h1><p class="recipient"></p><h2>' +
      path.title + '</h2><p>Data Engineering for SaaS · ' + path.label + '</p><p>Lesson checks, simulation, and final quiz completed</p>';
    certificate.querySelector('.recipient').textContent = recipient;
    document.body.append(certificate);
    window.print();
    certificate.remove();
  };
  updateProgress();
}

if (path) renderPath();
else renderSeries();

if (location.hash === '#watch') document.getElementById('watch')?.scrollIntoView();
