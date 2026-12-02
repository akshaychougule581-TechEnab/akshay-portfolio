'use strict';

const storageKey = 'fieldwork:industrial-ai-essentials:v1';
const main = document.querySelector('#main');
const nav = document.querySelector('#path-nav');
const download = '<a class="button secondary" href="downloads/essentials-lab-kit.zip" download>Download lab kit (ZIP)</a>';
const href = index => '#module-' + (index + 1);
const record = (() => {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; } catch { return {}; }
})();
record.modules ??= {};

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(record));
    return '';
  } catch {
    return ' Browser storage is unavailable. Progress lasts until you leave this page.';
  }
}

function resultFor(index) {
  return record.modules[index] ??= {};
}

function hasPassed(index) {
  return resultFor(index).lab && resultFor(index).quiz >= 3;
}

function passedCount() {
  return modules.filter((_, index) => hasPassed(index)).length;
}

function refreshNavigation(route) {
  const links = [['Overview','#overview'], ...modules.map(({title},index) =>
    [(hasPassed(index) ? '✓ ' : '') + (index + 1) + '. ' + title,href(index)]),
    ['Capstone','#capstone'],['Badge and certificate','#credential']];
  nav.innerHTML = links.map(([title,url]) =>
    `<a href="${url}" ${route === url ? 'aria-current="page"' : ''}>${title}</a>`).join('');
  document.querySelector('#progress').value = passedCount();
  document.querySelector('#passed-count').textContent = passedCount() + ' / ' + modules.length;
}

function kit() {
  return `<div class="download"><div><h2>North Pumping Station lab kit</h2><p>Includes plant brief, sample records and a generator for the longer historian exports.</p></div>${download}</div>`;
}

function overview() {
  const first = modules.findIndex((_,i) => !hasPassed(i));
  const action = record.awardedAt ? ['View your credential','#credential'] :
    first === -1 ? ['Open capstone','#capstone'] :
    [record.started ? 'Resume Essentials' : 'Start Module 1',href(first)];
  return `<section class="hero"><p class="kicker">Level 1 · Self-paced learning path</p>
    <h1>Data Engineering for Industrial AI <span class="hero-sub">Essentials</span></h1>
    <p>Trace a plant measurement from its source, then build and document a dataset a reliability engineer can use for a pump condition study.</p>
    <p class="meta">5 modules · 16 lessons · 5 labs · 1 capstone · 38–44 hours</p>
    <a class="button" href="${action[1]}">${action[0]}</a></section>
    <section class="panel"><h2>Before you start</h2><p>This path is for data engineers, OT/IT engineers, reliability and process engineers, and analysts moving into industrial data work.</p>
    <p>Bring basic Python, dataframe and SQL skills (functions, loops, SELECT, JOIN and GROUP BY). The lab kit uses fictional data and runs locally.</p>
    <p>In each module, watch the instructor introduction, study the worked examples, practice, complete the lab and check your understanding. Your progress is saved in this browser.</p></section>
    ${kit()}
    <section class="panel"><h2>Path curriculum</h2>
    ${modules.map((module,index) => `<article class="path-card"><div><h3><a href="${href(index)}">${index+1}. ${module.title}</a></h3><p>${module.lessons.length} lessons · ${module.time} · ${hasPassed(index) ? 'Passed' : 'Module lab and quiz'}</p></div></article>`).join('')}
    <article class="path-card"><div><h3><a href="#capstone">Capstone · Publish a documented pump dataset</a></h3><p>8–10 hours · Rubric and submission checklist</p></div></article></section>`;
}

function media(index, type) {
  const id = (index + 1) + '-' + type;
  const label = type === 'instructor' ? 'Instructor introduction' : 'Worked demonstration';
  return `<figure><video controls playsinline preload="none" poster="media/${id}.jpg" aria-label="${label}">
    <source src="media/${id}.mp4" type="video/mp4"><track kind="captions" src="media/${id}.vtt" label="English" srclang="en">
    <a href="media/${id}.mp4">Open ${label.toLowerCase()}</a></video>
    <figcaption><strong>${label}</strong> · AI narration</figcaption>
    <details><summary>Read transcript</summary>${narration[id].map(line => `<p>${line}</p>`).join('')}</details></figure>`;
}

function question([prompt,options], name) {
  return `<fieldset><legend>${prompt}</legend>${options.map((answer,index) =>
    `<label class="option"><input type="radio" name="${name}" value="${index}" required> <span>${answer}</span></label>`).join('')}</fieldset>`;
}

function simulation(index) {
  const configs = [
    ['Compare two pump pressure readings', 'Pressure reference', ['Raw instrument values','Convert to absolute kPa'], 'Atmospheric pressure','101.3'],
    ['Explore the compressor trip records', 'Choose a source', ['Digital signal','Alarm log','Work order'], 'Source time offset in seconds','0'],
    ['Test an as-of join', 'Match rule', ['Latest prior value','Closest value'], 'Maximum distance in minutes','15'],
    ['Trace the installed equipment at PU-A', 'Observation date', ['Before replacement (June 10)','After replacement (June 12)'], 'Replacement day in June','11'],
    ['Test a flatline rule', 'Review the recording', ['No corroborating record','Communication fault and substituted quality code'], 'Minimum unchanged minutes','20']
  ];
  const [title, label, choices, number, initial] = configs[index];
  return `<form id="sim" aria-labelledby="sim-title"><h3 id="sim-title">${title}</h3>
    <div class="sim-controls"><label>${label}<select name="choice">${choices.map((item,i)=>`<option value="${i}">${item}</option>`).join('')}</select></label>
    <label>${number}<input required type="number" name="number" min="${index===1?-3600:index===3?1:0}" max="${[150,3600,120,30,120][index]}" step="${index===0?'0.1':'1'}" value="${initial}"></label>
    <button type="submit">Run simulation</button></div><p class="feedback" role="status"></p></form>`;
}

function computeSimulation(index, choice, input) {
  if (index === 0) {
    if (!choice) return 'The instruments show 1.50 bar gauge and 251.3 kPa absolute. Choose a common unit and reference to compare them.';
    const absolute = 150 + input;
    return `The gauge reading becomes ${absolute.toFixed(1)} kPa absolute. The difference from the second reading is ${Math.abs(absolute - 251.3).toFixed(1)} kPa under your atmospheric pressure assumption.`;
  }
  if (index === 1) {
    const records = [[14,10,'Signal reports the stopped state.'], [14,12,'Alarm records a trip message.'], [14,42,'Sample maintenance notification notes the trip.']];
    const [minute, second, explanation] = records[choice];
    const time = new Date(Date.UTC(2026,0,1,2,minute,second+input)).toISOString().slice(11,19);
    return `${time} UTC, after applying the offset. ${explanation} The recorded times can refer to different actions as well as different clocks.`;
  }
  if (index === 2) {
    const distance = choice ? 2 : 18;
    if (distance > input) return 'No match meets the selected tolerance. Preserve a missing load value for the 09:18 observation.';
    return choice ? 'Matched 09:20, two minutes after the 09:18 sample. The match uses a future value.' :
      'Matched 09:00, eighteen minutes before the 09:18 sample. The match uses the last available prior value.';
  }
  if (index === 3) {
    const day = choice ? 12 : 10;
    const asset = day < input ? 'P-101' : 'P-103';
    return `On June ${day}, functional location PU-A points to ${asset} with a June ${input} replacement. Use ${asset} to look up equipment-specific history for that observation.`;
  }
  if (input > 30) return 'The repeated segment lasted 30 minutes and did not meet your minimum duration.';
  return choice ? 'The rule flagged the segment. A communication fault and substituted quality support investigating a held value. Preserve the original segment and attach the flags.' :
    'The rule flagged the segment. There is insufficient evidence to confirm a sensor fault. Keep the flag and review an independent source.';
}

function modulePage(index) {
  const module = modules[index];
  const state = resultFor(index);
  return `<section class="hero"><p class="kicker">Module ${index+1} of ${modules.length} · ${module.time}</p><h1>${module.title}</h1><p>${module.scenario}</p></section>
    <section class="panel"><h2>Learning objectives</h2><ul>${module.objectives.map(item => `<li>${item}</li>`).join('')}</ul></section>
    <section class="panel"><h2>Watch</h2><div class="media">${media(index,'instructor')}${media(index,'demo')}</div></section>
    <section class="panel"><h2>Concept map</h2>
    ${index === 0 || index === 1 ? '<figure class="plant"><img src="media/plant-schematic.png" width="1120" height="430" alt="The circulation loop runs from inlet vessel V-11 through pump P-101 to return header H-2. Pressure is measured on both sides of the pump and a sensor records pump vibration."><figcaption>North Pumping Station · P-101 circulation loop</figcaption></figure>' : ''}
    <ol class="flow">${module.visual.map(([title,detail]) => `<li><strong>${title}</strong><span>${detail}</span></li>`).join('')}</ol></section>
    <h2>Lessons</h2>
    ${module.lessons.map(([title,concept,example,mistake,practice],n) => `<article class="lesson"><h3>${index+1}.${n+1} ${title}</h3><p>${concept}</p>
    ${[['Worked example',example],['Common mistake',mistake],['Try it',practice]].map(([label,body]) => `<div class="lesson-part"><strong>${label}</strong><p>${body}</p></div>`).join('')}
    <details><summary>${fieldNotes[index][n][0]}</summary><p>${fieldNotes[index][n][1]}</p></details>
    <form class="formative" data-lesson="${n}">${question(formativeChecks[index][n],'practice-answer')}<button type="submit">Check your thinking</button><p class="feedback" role="status"></p></form></article>`).join('')}
    <section class="panel" id="lab"><p class="meta">Hands-on lab</p><h2>${module.lab.title}</h2><ol>${module.lab.steps.map(step=>`<li>${step}</li>`).join('')}</ol><p><strong>Deliverable</strong> · ${module.lab.output}</p>${download}</section>
    ${simulation(index)}
    <form id="lab-check" aria-labelledby="lab-check-title"><h3 id="lab-check-title">Lab checkpoint</h3>${question(module.lab.task,'lab-answer')}
    <label class="option"><input required type="checkbox" name="own-work"> I completed the lab and saved its deliverable.</label>
    <button type="submit">Check and record lab</button><p class="feedback" role="status">${state.lab ? 'Lab recorded.' : ''}</p></form>
    <form id="module-quiz" aria-labelledby="quiz-title"><h2 id="quiz-title">Knowledge check</h2><p>Answer at least three of four correctly to pass. You can retry.</p>
    ${module.quiz.map((item,i)=>question(item,'q'+i)).join('')}<button type="submit">Check answers</button>
    <div class="feedback" role="status">${state.quiz !== undefined ? 'Best score ' + state.quiz + ' / 4.' : ''}</div></form>
    <section class="panel"><h2>Reflection</h2><p>${module.reflection}</p><label for="reflection">Private notes</label><textarea id="reflection"></textarea></section>
    <a class="button" href="${index+1<modules.length ? href(index+1) : '#capstone'}">${index+1<modules.length ? 'Next module' : 'Open capstone'}</a>`;
}

function bindModule(index, route) {
  main.querySelectorAll('.formative').forEach(form => {
    const check = formativeChecks[index][Number(form.dataset.lesson)];
    form.onsubmit = event => {
      event.preventDefault();
      const correct = Number(new FormData(form).get('practice-answer')) === check[2];
      form.querySelector('.feedback').textContent = (correct ? 'Correct. ' : 'Try again. ') + check[3];
    };
  });

  main.querySelector('#sim').onsubmit = event => {
    event.preventDefault();
    const form = event.currentTarget;
    const settings = new FormData(form);
    form.querySelector('.feedback').textContent = computeSimulation(index,Number(settings.get('choice')),Number(settings.get('number')));
  };
  main.querySelector('#lab-check').onsubmit = event => {
    event.preventDefault();
    const form = event.currentTarget;
    const task = modules[index].lab.task;
    const correct = Number(new FormData(form).get('lab-answer')) === task[2];
    if (correct) resultFor(index).lab = true;
    form.querySelector('.feedback').textContent = (correct ? 'Lab recorded. ' : 'Review the lab and try again. ') + task[3] + (correct ? persist() : '');
    refreshNavigation(route);
  };
  main.querySelector('#module-quiz').onsubmit = event => {
    event.preventDefault();
    const form = event.currentTarget;
    const answers = new FormData(form);
    const review = modules[index].quiz.map((item,i) => [Number(answers.get('q'+i)) === item[2],item[3]]);
    const score = review.filter(([ok])=>ok).length;
    const state = resultFor(index);
    state.quiz = Math.max(state.quiz ?? 0,score);
    const saved = persist();
    form.querySelector('.feedback').innerHTML = `<strong>Score ${score} / 4 · ${score>=3 ? 'Knowledge check passed' : 'Review and retry'}</strong>
      <ol>${review.map(([ok,reason]) => `<li>${ok ? 'Correct. ' : 'Review. '}${reason}</li>`).join('')}</ol>${saved}`;
    refreshNavigation(route);
  };
  const notes = main.querySelector('#reflection');
  notes.value = resultFor(index).notes ?? '';
  notes.onchange = () => { resultFor(index).notes = notes.value; persist(); };
}

function capstone() {
  return `<section class="hero"><p class="kicker">Applied capstone · 8–10 hours</p><h1>Publish a documented pump dataset</h1>
    <p>A reliability engineer needs roughly six months of P-101 history to start a condition monitoring study. Prepare the supplied historian export, alarms, operating events and work orders for reuse.</p></section>
    ${kit()}
    <section class="panel"><h2>Required deliverables</h2><ol>
    <li>A reproducible ingestion and cleaning pipeline in Git, runnable with one command.</li>
    <li>A date-partitioned Parquet dataset with quality flags and units.</li>
    <li>A model of assets, tags, events and work orders, with a relationship diagram.</li>
    <li>A quality report with defect counts, handling decisions and before-and-after pass rates.</li>
    <li>A data dictionary with column descriptions, units, sources and limitations.</li>
    <li>A README with setup, assumptions, one supported analysis, one limitation and a question for the process owner.</li></ol>
    <p>Suggested order · Inventory inputs, ingest and profile, model and flag, document, then ask someone to rerun it from a fresh checkout.</p>
    <p>Stretch goal · Add an incremental mode for new files.</p></section>
    <section class="panel"><h2>Capstone rubric</h2><div class="table-wrap"><table><thead><tr><th scope="col">Criterion</th><th scope="col">Points</th><th scope="col">Strong work</th></tr></thead>
    <tbody>${rubric.map(([label,points,description])=>`<tr><th scope="row">${label}</th><td>${points}</td><td>${description}</td></tr>`).join('')}</tbody></table></div></section>
    <form id="capstone-check"><h2>Record your capstone review</h2><p>Complete all five module labs and knowledge checks. Score at least 70/100 on the capstone and 70% overall. Overall weighting is knowledge checks 20%, module labs 30%, capstone 50%.</p>
    <p>This self-paced path stores a self-review in your browser. If you have a peer reviewer, use their score.</p>
    <label for="evidence">Where did you save your project?</label><input id="evidence" name="evidence" placeholder="Local project folder or repository URL" required maxlength="250">
    ${rubric.map(([label,points],i)=>`<label class="rubric-entry">${label} (out of ${points}) <input name="rubric-${i}" required type="number" min="0" max="${points}" step="1"></label>`).join('')}
    <label class="option"><input required type="checkbox" name="all"> I saved all six deliverables and checked that a fresh checkout can reproduce the dataset.</label>
    <button type="submit">Save capstone review</button><p class="feedback" role="status"></p>
    <p id="credential-link" ${record.awardedAt ? '' : 'hidden'}><a href="#credential">Open your badge and certificate</a></p></form>`;
}

function bindCapstone() {
  const form = main.querySelector('#capstone-check');
  const old = record.review;
  if (old) {
    form.elements.evidence.value = old.evidence;
    old.scores.forEach((score,i) => { form.elements['rubric-'+i].value = score; });
    form.elements.all.checked = true;
  }
  form.onsubmit = event => {
    event.preventDefault();
    const data = new FormData(form);
    const feedback = form.querySelector('.feedback');
    const evidence = String(data.get('evidence')).trim();
    if (!evidence) { feedback.textContent = 'Enter a folder or repository for your saved project.'; form.elements.evidence.focus(); return; }
    const scores = rubric.map((_,i)=>Number(data.get('rubric-'+i)));
    const capstoneScore = scores.reduce((sum,score)=>sum+score,0);
    const quizPoints = modules.reduce((sum,_,i)=>sum+(resultFor(i).quiz ?? 0),0);
    const labsPassed = modules.filter((_,i)=>resultFor(i).lab).length;
    const overall = quizPoints + 6*labsPassed + capstoneScore/2;
    record.review = {evidence,scores};
    if (passedCount() === modules.length && capstoneScore >= 70 && overall >= 70) {
      record.awardedAt ??= new Date().toISOString();
      form.querySelector('#credential-link').hidden = false;
      feedback.textContent = `Capstone passed (${capstoneScore}/100) · Overall score ${overall}% · Credential available.` + persist();
    } else {
      feedback.textContent = `Review saved · Capstone ${capstoneScore}/100 · Overall score ${overall}%. Complete five modules and meet the score requirements to unlock your credential.` + persist();
    }
  };
}

function credential() {
  if (!record.awardedAt) return `<section class="panel"><h1>Badge and certificate</h1><p>Pass the five modules and the capstone to earn your Essentials credential.</p><a class="button" href="#capstone">See capstone requirements</a></section>`;
  const date = new Intl.DateTimeFormat(undefined,{dateStyle:'long'}).format(new Date(record.awardedAt));
  return `<section class="panel printable"><div class="row"><div><label for="learner-name">Name on certificate</label><input id="learner-name" maxlength="80" autocomplete="name" placeholder="Learner name"></div><button id="print" type="button">Print or save as PDF</button></div>
    <article class="credential"><div class="badge" role="img" aria-label="Industrial AI Essentials shield badge">◈ <span>Industrial AI</span> Essentials</div>
    <p class="meta">SaaS Fieldwork Academy · Self-paced completion</p><h1>Certificate of Completion</h1><p>Awarded to</p><h2 id="recipient">Technical Learner</h2>
    <p>Data Engineering for Industrial AI · Essentials</p><p>Completed ${date}</p></article></section>`;
}

function render(focus = true) {
  const requested = location.hash;
  if (requested === '#main') { main.focus(); return; }
  const moduleIndex = modules.findIndex((_,i)=>href(i)===requested);
  const route = moduleIndex >= 0 || ['#capstone','#credential'].includes(requested) ? requested : '#overview';
  if (moduleIndex >= 0) {
    record.started = true;
    persist();
    main.innerHTML = modulePage(moduleIndex);
    bindModule(moduleIndex,route);
  } else if (route === '#capstone') {
    record.started = true;
    persist();
    main.innerHTML = capstone();
    bindCapstone();
  } else if (route === '#credential') {
    main.innerHTML = credential();
    if (record.awardedAt) {
      const name = main.querySelector('#learner-name');
      const recipient = main.querySelector('#recipient');
      name.value = record.name ?? '';
      const setName = () => { recipient.textContent = name.value.trim() || 'Technical Learner'; };
      setName();
      name.oninput = () => { setName(); record.name = name.value.trim(); persist(); };
      main.querySelector('#print').onclick = () => window.print();
    }
  } else {
    main.innerHTML = overview();
  }
  refreshNavigation(route);
  if (focus) { main.focus({preventScroll:true}); window.scrollTo(0,0); }
}
document.querySelector('.skip').addEventListener('click',event=>{ event.preventDefault(); main.focus(); });
window.addEventListener('hashchange',()=>render());
render(false);
