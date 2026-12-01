'use strict';
const cohort = new Set(['E-101','E-102','E-103','E-104','E-105']);
const events = ['E-101','E-101','E-103','E-999','E-104'];
const questions = [
  ['Which records define the denominator?', ['All incoming events','The five eligible enrollments','Only passed enrollments'], 1, 'Use the eligible cohort as the denominator.'],
  ['Why does E-101 appear twice in the raw events?', ['Two events can refer to the same enrollment','It belongs to two learners','Two event IDs prove two completions'], 0, 'An event ID identifies an event. The enrollment ID tells you which enrollment completed.'],
  ['What should happen to E-999 in this cohort report?', ['Count it as passed','Replace its ID with a missing enrollment','Exclude it from the calculation and investigate it separately'], 2, 'The event has no match in the eligible cohort.'],
  ['What rate should the dashboard show?', ['100%','80%','60%'], 2, 'Three eligible completions divided by five eligible enrollments is 60%.']
];
const get = id => document.getElementById(id);
const progressKey = 'fieldwork:data-engineering:beginner:v1';
let progress = {lab:false, quiz:false};
try { progress = JSON.parse(localStorage.getItem(progressKey)) || progress; } catch {}
function showCompletion() {
  get('completion').textContent = progress.lab && progress.quiz ? 'Course complete. You verified the completion rate and passed the quiz.' : '';
}
function saveProgress() {
  try { localStorage.setItem(progressKey, JSON.stringify(progress)); } catch {}
  showCompletion();
}
document.querySelectorAll('[data-answer]').forEach(button => {
  button.onclick = () => {
    get('check').textContent = button.dataset.answer === 'one' ? 'Correct. Both events point to one enrollment.' : 'Try again. Compare the enrollment ID on the two events.';
  };
});
function showEvents(decisions) {
  get('events').innerHTML = events.map((enrollment, index) =>
    '<tr><td>EV-0' + (index + 1) + '</td><td>' + enrollment + '</td><td>' + decisions[index] + '</td></tr>'
  ).join('');
}
showEvents(events.map(() => 'Awaiting run'));
get('pipeline').onsubmit = event => {
  event.preventDefault();
  const {dedupe, eligible} = event.currentTarget.elements;
  const seen = new Set();
  let counted = 0;
  const decisions = events.map(enrollment => {
    if (eligible.checked && !cohort.has(enrollment)) return 'Excluded · outside cohort';
    if (dedupe.checked && seen.has(enrollment)) return 'Excluded · repeated enrollment';
    seen.add(enrollment);
    counted++;
    return 'Included';
  });
  showEvents(decisions);
  const verified = dedupe.checked && eligible.checked;
  get('report').textContent = counted + ' counted out of ' + cohort.size + ' enrollments · ' + Math.round(counted / cohort.size * 100) + '%. ' +
    (verified ? 'Verified. Three distinct eligible enrollments completed.' : 'Check the repeated enrollment and the event from outside the cohort before publishing.');
  if (verified) {
    progress.lab = true;
    saveProgress();
  }
};
get('questions').innerHTML = questions.map(([prompt, options], index) => {
  const choices = options.map((option, choice) => '<label><input type="radio" name="q' + index + '" value="' + choice + '" required> ' + option + '</label>').join('');
  return '<fieldset><legend>' + (index + 1) + '. ' + prompt + '</legend>' + choices + '<p id="feedback-' + index + '" hidden></p></fieldset>';
}).join('');
get('assessment').onsubmit = event => {
  event.preventDefault();
  const answers = new FormData(event.currentTarget);
  let score = 0;
  questions.forEach(([, , answer, feedback], index) => {
    const correct = Number(answers.get('q' + index)) === answer;
    score += Number(correct);
    const message = get('feedback-' + index);
    message.hidden = false;
    message.textContent = (correct ? 'Correct. ' : 'Review this. ') + feedback;
  });
  if (score >= 3) progress.quiz = true;
  get('score').textContent = 'Score: ' + score + ' / 4. ' + (score >= 3 ? 'Quiz passed.' : 'Review the feedback and try again.');
  saveProgress();
};
showCompletion();
