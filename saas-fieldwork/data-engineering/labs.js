'use strict';

function dataTable(headers, rows, caption) {
  return '<div class="table-wrap" tabindex="0" role="region" aria-label="' + caption + '"><table><caption>' + caption +
    '</caption><thead><tr>' + headers.map(header => '<th scope="col">' + header + '</th>').join('') +
    '</tr></thead><tbody>' + rows.map(row => '<tr>' + row.map(cell => '<td>' + cell + '</td>').join('') +
    '</tr>').join('') + '</tbody></table></div>';
}

function mountLab(level, host, pass) {
  const labs = {beginner:mountValidationLab, intermediate:mountBatchLab, advanced:mountRecoveryLab};
  labs[level](host, pass);
}

function mountValidationLab(host, pass) {
  const records = [
    ['A1','Q4','Incorrect'], ['A2','Q4','Incorrect'], ['A3','','Incorrect'],
    ['A4','Q17','Incorrect'], ['A5','Q7','Correct']
  ];
  const validIds = new Set(Array.from({length:10}, (_, index) => 'Q' + (index + 1)));
  const draw = decisions => dataTable(['Answer','Question','Result','Decision'], records.map(
    ([id, question, result], i) => [id, question || 'Missing', result, decisions[i]]
  ), 'Quiz answer feed');
  host.innerHTML = '<div class="lab-layout"><div data-lab-table>' + draw(records.map(() => 'Awaiting run')) + '</div>' +
    '<form class="lab-controls"><label><input type="checkbox" name="complete"> Require a question ID</label>' +
    '<label><input type="checkbox" name="valid"> Allow only Q1–Q10</label>' +
    '<button type="submit">Run pipeline</button><p class="lab-status" role="status">Choose checks and run the pipeline.</p></form></div>';
  host.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const {complete, valid} = event.currentTarget.elements;
    const tally = new Map();
    const decisions = records.map(([, id, result]) => {
      if (complete.checked && !id) return 'Rejected · missing ID';
      if (valid.checked && id && !validIds.has(id)) return 'Rejected · invalid ID';
      if (result === 'Correct') return 'Valid · no incorrect count';
      const key = id || 'Unknown question';
      tally.set(key, (tally.get(key) || 0) + 1);
      return 'Counted';
    });
    host.querySelector('[data-lab-table]').innerHTML = draw(decisions);
    const counts = [...tally].map(([id, n]) => id + ': ' + n).join(' · ');
    const verified = complete.checked && valid.checked;
    host.querySelector('[role="status"]').textContent = 'Incorrect answers: ' + counts + '. ' +
      (verified ? 'Verified. Reteach Q4 and review the two rejected records separately.' : 'Check the invalid ID and the missing ID before publishing.');
    if (verified) pass();
  };
}

function mountBatchLab(host, pass) {
  const rows = [[121,'EV-121','Q4'],[122,'EV-122','Q7']];
  host.innerHTML = '<div class="lab-layout">' + dataTable(['Offset','Event','Question'], rows, 'New source rows') +
    '<form class="lab-controls"><label>Write mode <select name="write"><option value="append">Append every delivery</option><option value="key">Write once per event ID</option></select></label>' +
    '<label>Save checkpoint <select name="commit"><option value="early">Before writing</option><option value="after">After successful write</option></select></label>' +
    '<div class="button-row"><button type="button" data-action="fail" class="secondary">Simulate write failure</button>' +
    '<button type="button" data-action="run">Run new records</button><button type="button" data-action="replay" class="secondary" disabled>Replay same batch</button>' +
    '<button type="reset" class="quiet">Reset lab</button></div><p class="lab-status" role="status">Checkpoint 120 · Destination empty.</p></form></div>';
  const form = host.querySelector('form');
  const report = form.querySelector('[role="status"]');
  const replay = form.querySelector('[data-action="replay"]');
  let checkpoint = 120;
  let target = [];
  let failedSafely = false;
  form.onreset = () => {
    checkpoint = 120;
    target = [];
    failedSafely = false;
    replay.disabled = true;
    report.textContent = 'Checkpoint 120 · Destination empty.';
  };
  form.onclick = event => {
    const action = event.target.dataset.action;
    if (!action) return;
    const commitAfter = form.elements.commit.value === 'after';
    const uniqueWrite = form.elements.write.value === 'key';
    const batch = action === 'replay' ? rows : rows.filter(([offset]) => offset > checkpoint);
    if (batch.length && !commitAfter && action !== 'replay') checkpoint = 122;
    if (action === 'fail') {
      failedSafely = batch.length > 0 && checkpoint === 120 && commitAfter && uniqueWrite;
      report.textContent = 'Write failed · Checkpoint ' + checkpoint + ' · ' + target.length + ' destination rows. ' +
        (failedSafely ? 'The next run can still read the batch.' : 'Use a stable event key and commit after the write. Reset to try again.');
      return;
    }
    for (const [, id] of batch) {
      if (!uniqueWrite || !target.includes(id)) target.push(id);
    }
    if (batch.length && commitAfter) checkpoint = 122;
    replay.disabled = target.length === 0;
    const complete = action === 'replay' && failedSafely && uniqueWrite && commitAfter && checkpoint === 122 && target.length === 2;
    report.textContent = 'Checkpoint ' + checkpoint + ' · ' + target.length + ' destination rows. ' +
      (target.length ? 'Stored: ' + target.join(', ') + '. ' : 'No new rows were written. ') +
      (complete ? 'Verified. The replay kept both events without adding duplicates.' : 'Prove that a failed write and replay both leave the right result.');
    if (complete) pass();
  };
}

function mountRecoveryLab(host, pass) {
  const events = [
    ['A1',11,12], ['B2',14,16], ['B2',14,16], ['C3',14,20], ['D4',16,17]
  ];
  const time = minutes => '10:' + String(minutes).padStart(2,'0');
  const table = dataTable(['Event','Submitted','Received'], events.map(([id,sent,arrived]) => [id,time(sent),time(arrived)]), 'Retained incorrect-answer events');
  host.innerHTML = '<div class="lab-layout"><div>' + table + '<p class="small">Window: 10:10 inclusive to 10:15 exclusive.</p></div>' +
    '<form class="lab-controls"><label>Group records by <select name="clock"><option value="arrival">Arrival time</option><option value="event">Event time</option></select></label>' +
    '<label>Live lateness allowance <select name="delay"><option value="0">0 minutes</option><option value="2">2 minutes</option><option value="5">5 minutes</option></select></label>' +
    '<label><input type="checkbox" name="dedupe"> Count each event ID once</label>' +
    '<div class="button-row"><button type="button" data-action="live">Run live window</button>' +
    '<button type="button" data-action="replay" class="secondary" disabled>Backfill this window</button></div><p class="lab-status" role="status">Run the live window before backfilling.</p></form></div>';
  const form = host.querySelector('form');
  const report = form.querySelector('[role="status"]');
  const replay = form.querySelector('[data-action="replay"]');
  let liveVerified = false;
  form.onchange = () => {
    liveVerified = false;
    replay.disabled = true;
    report.textContent = 'Settings changed. Rerun the live window before backfilling.';
  };
  form.onclick = event => {
    const action = event.target.dataset.action;
    if (!action) return;
    const eventTime = form.elements.clock.value === 'event';
    const delay = Number(form.elements.delay.value);
    const dedupe = form.elements.dedupe.checked;
    const inWindow = events.filter(([, sent, arrived]) => {
      const clock = eventTime ? sent : arrived;
      return clock >= 10 && clock < 15;
    });
    const eligible = action === 'live' ? inWindow.filter(([, , arrived]) => arrived <= 15 + delay) : inWindow;
    const ids = eligible.map(([id]) => id);
    const counted = dedupe ? [...new Set(ids)] : ids;
    if (action === 'live') {
      liveVerified = eventTime && dedupe && delay === 2 && counted.length === 2;
      replay.disabled = false;
      report.textContent = 'Live window · ' + counted.length + ' counted. IDs: ' + (counted.join(', ') || 'none') +
        '. Events retained beyond the deadline: ' + ([...new Set(inWindow.filter(([, , arrived]) => arrived > 15 + delay).map(([id]) => id))].join(', ') || 'none') + '.';
      return;
    }
    const verified = liveVerified && counted.join(',') === 'A1,B2,C3';
    report.textContent = 'Backfill · ' + counted.length + ' counted. IDs: ' + (counted.join(', ') || 'none') + '. ' +
      (verified ? 'Reconciled. Three unique events match the retained source.' : 'Verify an event-time live run with a two-minute allowance and unique event IDs, then rerun the backfill.');
    if (verified) pass();
  };
}
