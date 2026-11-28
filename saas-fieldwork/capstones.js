'use strict';

const capstoneSelect = (label, name, options) => `<label>${label}<select name="${name}" required><option value="">Choose one</option>${options.map(([value,text]) => `<option value="${value}">${text}</option>`).join('')}</select></label>`;
const roleOptions = [['viewer','Viewer'],['analyst','Analyst'],['admin','Admin']];
const csvHeader = 'id,name,status,created_date';
const rawCsv = csvHeader + '\ncus_101,Northwind Studio,active,2026-11-28\ncus_102,Maple, Inc.,inactive,28/11/2026\ncus_103,Cedar Supply,enabled,2026-11-28\ncus_104,Harbor Works,active,2026-11-28';
const expectedCustomers = [
  ['cus_101','Northwind Studio','active','2026-11-28'],
  ['cus_102','Maple, Inc.','inactive','2026-11-28'],
  ['cus_103','Cedar Supply','active','2026-11-28'],
  ['cus_104','Harbor Works','active','2026-11-28']
];

const capstones = {
  foundations: {
    title:'Configure a pilot workspace',
    brief:'Northwind Studio runs its reports on India Standard Time. Maya manages members, Priya edits reports, and Dev only reads them. Configure the pilot and run its access tests.',
    instructions:'Each member needs the narrowest role that covers their job.',
    fields:capstoneSelect('Reporting time zone','zone',[['UTC','UTC'],['Asia/Kolkata','Asia/Kolkata'],['America/Chicago','America/Chicago']]) +
      capstoneSelect('Maya’s role','maya',roleOptions) + capstoneSelect('Priya’s role','priya',roleOptions) + capstoneSelect('Dev’s role','dev',roleOptions),
    submit:'Run pilot checks',
    evaluate(values) {
      const tests = [
        [values.zone === 'Asia/Kolkata','Reports use Northwind’s local day boundary.','Choose the time zone that matches India Standard Time.'],
        [values.maya === 'admin','Maya can manage members.','Maya needs permission to manage workspace membership.'],
        [values.priya === 'analyst','Priya can edit reports with limited access.','Priya needs report editing without membership controls.'],
        [values.dev === 'viewer','Dev can read reports without editing them.','Dev only needs read access.']
      ];
      return checkResults(tests);
    }
  },
  integrations: {
    title:'Collect every active customer record',
    brief:'Northwind needs an export of every active customer from RelayDesk. The collection API returns at most two records per request.',
    workflow:[
      ['Request the first page','Leave the cursor blank.'],
      ['Follow the cursor','Use next_cursor to fetch each remaining page.'],
      ['Verify the export','Validate the distinct records after next_cursor is null.']
    ],
    fields:capstoneSelect('Customer status','status',[['all','All statuses'],['active','Active'],['inactive','Inactive']]) +
      '<label>Next cursor<input name="cursor" type="text" maxlength="24" autocomplete="off" placeholder="Blank for first request"></label><button type="button" data-fetch-page>Send request</button><pre class="capstone-output" data-api-output aria-label="API response">Send a request to see the response.</pre>',
    submit:'Validate export',
    setup(form) {
      let activeQuery = null;
      let nextCursor = null;
      const captured = new Set();
      let end = false;
      const panel = form.querySelector('[data-api-output]');
      form.querySelector('[data-fetch-page]').onclick = () => {
        const values = Object.fromEntries(new FormData(form));
        const cursor = values.cursor.trim();
        if (!values.status) { panel.textContent = 'Choose a customer status and try again.'; return; }
        if (cursor && (cursor !== nextCursor || activeQuery !== values.status)) {
          panel.textContent = 'HTTP 400 · The cursor does not match this query.';
          return;
        }
        if (!cursor) { captured.clear(); activeQuery = values.status; end = false; }
        const offset = cursor ? Number(cursor.slice('relay-'.length)) : 0;
        const records = expectedCustomers.filter(([, ,status]) => values.status === 'all' || values.status === status);
        const data = records.slice(offset,offset+2).map(([id,name,status]) => ({id,name,status}));
        data.forEach(row => captured.add(row.id));
        nextCursor = offset + 2 < records.length ? 'relay-' + (offset + 2) : null;
        end = nextCursor === null;
        panel.textContent = 'HTTP 200 OK\n' + JSON.stringify({data,next_cursor:nextCursor, distinct_rows_collected:captured.size},null,2);
      };
      return () => checkResults([
        [activeQuery === 'active','The active-only filter was used.','Start your export using the active-only filter.'],
        [end,'The API reached its final page.','Follow the next_cursor returned by the API until it is null.'],
        [captured.size === 3 && ['cus_101','cus_103','cus_104'].every(id => captured.has(id)),
          'The export contains all three active customer IDs.','The finished export must include the three distinct active customer IDs.']
      ]);
    }
  },
  'data-and-reporting': {
    title:'Repair a CSV and reconcile the dashboard',
    brief:'The RelayDesk import was rejected. Repair the input and enter the count of distinct active customers that should appear in the dashboard.',
    instructions:'Keep all four customer IDs and company names. Use YYYY-MM-DD dates, quote any company name that contains a comma, and map enabled to active.',
    fields:`<label>Customer CSV<textarea rows="7" name="csv" spellcheck="false" maxlength="1200" required>${rawCsv}</textarea></label>
      <label>Expected active customer count<input type="number" name="count" min="0" max="20" step="1" required></label>`,
    submit:'Run import and reconciliation checks',
    evaluate(values) {
      const [header,...lines] = values.csv.trim().split(/\r?\n/);
      const rows = lines.map(parseCsvRow);
      const schemaPassed = header === csvHeader && rows.length === 4 && rows.every(row => row?.length === 4);
      const recordsPassed = schemaPassed && expectedCustomers.every(expected =>
        rows.some(row => expected.every((cell,index) => row[index] === cell)));
      const count = new Set(rows.filter(row => row?.[2] === 'active').map(row => row[0])).size;
      return checkResults([
        [schemaPassed,'The header and all four row structures are valid.','Keep the four-column header and quote any name with a comma.'],
        [recordsPassed,'All customer records match the required cleaned values.','Check text, dates, and statuses for all four expected IDs.'],
        [recordsPassed && Number(values.count) === count,'The dashboard count matches the distinct active IDs.','Use the distinct count of active customers in the corrected file.']
      ]);
    }
  },
  troubleshooting: {
    title:'Restore a failed customer sync',
    brief:'An overnight RelayDesk sync failed. Trace the failed request, apply a correction in the simulation, and report the verified outcome.',
    instructions:'Use the run evidence to identify the failing request. A successful fetch alone does not confirm the records were written.',
    evidence:'02:00:00 job=sync_42 START\n02:00:01 job=sync_42 req=req_812 GET /v1/customers\n02:00:02 job=other_19 req=req_900 503\n02:00:02 job=sync_42 req=req_812 401 (token expired)\n02:00:03 job=sync_42 WRITE not started',
    fields:'<label>Failed request ID<input name="request" type="text" maxlength="30" autocomplete="off" required></label>' +
      capstoneSelect('Action to apply','fix',[['filters','Change the customer status filter'],['credential','Configure a valid job credential'],['dashboard','Recalculate the dashboard']]) +
      '<button type="button" data-rerun>Run simulated retest</button><pre class="capstone-output" data-trace aria-label="Retest output">Run a retest to inspect the result.</pre>' +
      '<label>Records verified as written<input name="records" type="number" min="0" max="100" step="1" required></label>' +
      capstoneSelect('What should the customer hear?','update',[
        ['closed','All future syncs are confirmed successful.'],
        ['verify','The retry wrote the records. The next scheduled run still needs verification.'],
        ['fetch','The API returned 200, so the downstream result is irrelevant.']
      ]),
    submit:'Verify incident handoff',
    setup(form) {
      let verified = false;
      form.querySelector('[data-rerun]').onclick = () => {
        const trace = form.querySelector('[data-trace]');
        verified = form.elements.request.value.trim() === 'req_812' && form.elements.fix.value === 'credential';
        trace.textContent = verified ? 'job=sync_43 · req=req_813\nFETCH 200 · PARSE 5/5 · WRITE 5/5\nNext scheduled run: pending'
          : 'Retest did not resolve sync_42. Confirm the request ID and the fix.';
      };
      return values => checkResults([
        [values.request.trim() === 'req_812','The trace identifies the failed request.','Match the request to sync_42 and its 401 response.'],
        [verified && values.fix === 'credential','The retest ran with a valid job credential.','Apply the correction and run the simulated retest.'],
        [verified && Number(values.records) === 5,'The handoff includes the verified write count.','Use the WRITE result from a successful retest.'],
        [values.update === 'verify','The status update states what was confirmed and what is pending.','Describe the result verified by the retest and the next scheduled check.']
      ]);
    }
  }
};

function checkResults(tests) {
  return {passed:tests.every(([ok]) => ok), messages:tests.map(([ok,yes,no]) => ({ok,text:ok?yes:no}))};
}

function parseCsvRow(line) {
  const syntax = /(?:^|,)(?:"((?:[^"]|"")*)"|([^",]*))/g;
  const cells = [];
  let consumed = 0;
  for (const match of line.matchAll(syntax)) {
    if (match.index !== consumed) return null;
    consumed += match[0].length;
    cells.push(match[1] === undefined ? match[2] : match[1].replaceAll('""','"'));
  }
  return consumed === line.length ? cells : null;
}

function renderCapstone(view, id) {
  const path = learningPaths.find(item => item.id === id);
  if (!path) {
    view.innerHTML = '<h1>Capstone labs</h1><p>Choose a learning path to find its capstone.</p><a class="btn primary" href="#catalog">Browse learning paths</a>';
    return;
  }
  const activity = capstones[id];
  const progress = academyPathProgress(path);
  view.innerHTML = `<div class="academy-learning">
    <a class="text-link" href="${pathHref(path)}">${path.title}</a>
    <section class="learning-intro"><p class="meta">Independent capstone · About 15 min</p><h1>${activity.title}</h1><p>${activity.brief}</p>
      <p id="capstone-status" class="meta">${progress.capstone ? 'Passed' : 'Ready to start'}</p></section>
    <section class="learning-panel"><h2>Your task</h2>
      ${activity.workflow ? `<ol class="capstone-workflow" aria-label="Pagination workflow">${activity.workflow.map(([step,detail]) => `<li><strong>${step}</strong><span>${detail}</span></li>`).join('')}</ol>` : `<p>${activity.instructions}</p>`}
      ${activity.evidence ? `<pre class="capstone-output">${activity.evidence}</pre>` : ''}
      <form id="capstone-form">${activity.fields}<button class="primary">${activity.submit}</button></form>
      <div id="capstone-result" tabindex="-1" role="status"></div>
    </section>
    <p class="muted">Pass this lab and all three path courses to earn a SaaS Fieldwork badge. Capstone progress is saved in this browser.</p>
  </div>`;
  const form = view.querySelector('#capstone-form');
  const evaluator = activity.setup ? activity.setup(form) : activity.evaluate;
  form.onsubmit = event => {
    event.preventDefault();
    const result = evaluator(Object.fromEntries(new FormData(form)));
    let saved = false;
    if (result.passed) {
      try {
        localStorage.setItem('launchpad-capstone-v1:' + id, JSON.stringify({passed:true}));
        saved = true;
      } catch { /* A result can still be shown when storage is unavailable. */ }
      view.querySelector('#capstone-status').textContent = saved ? 'Passed' : 'Passed for this session';
    }
    const output = view.querySelector('#capstone-result');
    output.innerHTML = `<h3>${result.passed ? 'Capstone passed' : 'Review the checks and try again'}</h3><ul>
      ${result.messages.map(({ok,text}) => `<li><strong>${ok ? 'Pass' : 'Review'}</strong> · ${text}</li>`).join('')}</ul>
      ${saved ? '<a class="text-link" href="#learning">View My learning</a>' :
        result.passed ? '<p>Your browser did not save this result.</p>' : ''}`;
    output.focus();
  };
}
