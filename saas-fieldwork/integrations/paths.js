'use strict';

const curriculum = [
  {
    id:'foundations',
    title:'SaaS Platform Foundations',
    summary:'Explain how a SaaS platform works, assign workspace permissions, and prepare a customer for launch.',
    level:'Beginner',
    courses:[
      {
        id:'how-saas-works',
        title:'How a SaaS Product Works',
        goal:'Trace a user action through the service and identify who owns the next step.',
        scenario:'Northwind Studio is moving its customer operations from a spreadsheet to RelayDesk. Help the onboarding lead explain what happens when a user opens a customer record.',
        topics:[
          ['Trace a request','The browser provides the interface. RelayDesk’s service receives the request, applies business rules, and reads or writes stored data. A response carries the result back to the interface.','Browser → application service → data store → response'],
          ['Find the workspace boundary','A tenant is a customer boundary in a shared service. RelayDesk uses a workspace for each tenant. A user may belong to several workspaces, so use the active workspace when interpreting what the person can see.','Northwind Studio: ws_northwind\nHarbor Works: ws_harbor'],
          ['Separate setup and service ownership','For RelayDesk, the provider operates the hosted service. The customer manages its users, workspace settings, and data choices. A problem may need someone on either side to act.','Inviting an analyst → customer admin\nConfirmed hosted-service incident → provider support']
        ],
        evidence:["Browser: GET /v1/customers/cus_101\nSession: valid\nNext: check permissions and read the record", "Signed in as Priya\nMemberships: ws_northwind, ws_harbor\nRequested record: cus_101 in Northwind", "Northwind workspace: available\nMaya: Admin\nNew analyst: no membership found"],
        practice:[
          ['The browser has sent a valid request to open customer cus_101. Which component checks access and reads the record?', ['Application service','Browser address bar','Spreadsheet export'], 0, 'The application service applies access rules and reads the stored record.'],
          ['The member belongs to Northwind and Harbor Works. Which context should you verify before opening the record?', ['The browser’s font setting','The active workspace ID','The speed of the network'], 1, 'The workspace ID establishes the tenant context for the request.'],
          ['The service is operational. A new analyst has never been invited to the Northwind workspace. Who should act?', ['The provider’s hosting team','The customer’s workspace admin','The external notification vendor'], 1, 'The workspace admin owns invitations for this customer.']
        ],
        questions:[
          ['What does the browser provide in a typical web SaaS workflow?', ['A user interface for the service','A dedicated production database','The provider’s deployment pipeline'],0,'The browser displays the interface and sends requests to the hosted service.'],
          ['What should you check first when a valid account sees records for a different customer workspace?', ['Its subscription renewal date','Its active workspace ID','Its operating system language'],1,'The active workspace determines the tenant context of the data.'],
          ['Who operates the hosted RelayDesk application?', ['Each analyst','The customer’s CSV owner','The provider'],2,'RelayDesk’s provider operates the hosted service.'],
          ['The service sends a denial after checking an authenticated request. Which layer made the access decision?', ['The browser toolbar','The application service','The exported report'],1,'The service applies the authorization rules.'],
          ['Which example belongs to a customer workspace admin?', ['Inviting an authorized analyst','Repairing the provider’s production database','Deploying a provider service update'],0,'Workspace access setup is the customer admin’s responsibility in this scenario.']
        ]
      },
      {
        id:'workspace-permissions',
        title:'Workspaces, Users, and Permissions',
        goal:'Choose and verify the smallest role that supports each person’s job.',
        scenario:'Northwind Studio needs three people to use RelayDesk. Give each person the access they need in the Northwind workspace.',
        topics:[
          ['Identity and membership','Authentication establishes who the user is. A workspace membership links that identity to a particular workspace. A role on the membership determines what the user can do there.','priya@example.test → ws_northwind → Analyst'],
          ['Read the role matrix','In RelayDesk, Viewer can view dashboards. Analyst can view dashboards and edit reports. Admin can also manage members and settings. Choose the narrowest role that covers every assigned task.','Viewer: view\nAnalyst: view + edit reports\nAdmin: view + edit + manage'],
          ['Test permissions before handoff','Verify one action the role should allow and one action it should deny. When a person changes jobs, review membership and remove privileges they no longer need.','Viewer can open the customer dashboard.\nViewer cannot edit the dashboard report.']
        ],
        evidence:["Maya’s duties\n• Invite staff\n• Change workspace settings", "Priya’s duties\n• Review dashboards\n• Create and edit reports", "Dev’s duties\n• Review dashboards only\nProposed role: Viewer"],
        practice:[
          ['Maya will invite staff and change workspace settings. Which role meets her requirements?', ['Viewer','Admin','Analyst'], 1, 'Managing members and workspace settings requires Admin.'],
          ['Priya creates and edits customer reports. Which role is sufficient?', ['Analyst','Viewer','Admin'], 0, 'Analyst covers report editing with fewer privileges than Admin.'],
          ['Dev only reviews dashboards. What access test confirms the role is correct?', ['Confirm that Dev can edit and delete reports','Confirm that Dev can invite analysts','Confirm that Dev can view the dashboard and is denied report editing'], 2, 'The positive and negative checks confirm what the Viewer role allows.']
        ],
        questions:[
          ['Where should you grant Priya’s role when she works in Northwind only?', ['On her Northwind workspace membership','On every workspace','On the browser profile'],0,'Scope the role to the workspace where the person works.'],
          ['A user can sign in but cannot edit a report. Which concept explains the denial?', ['Authentication','Authorization','Pagination'],1,'Authorization determines which actions an authenticated user can perform.'],
          ['Which role is sufficient for someone who only reads dashboards?', ['Admin','Analyst','Viewer'],2,'Viewer covers the required action with the fewest privileges.'],
          ['An admin transfers to a reporting-only role. What should you do?', ['Keep Admin in case it is needed','Change the membership to Analyst after confirming the new duties','Disable everyone’s membership'],1,'Review and remove privileges that the new job no longer requires.'],
          ['Which pair best verifies a Viewer assignment?', ['View succeeds and edit is denied','Sign-in succeeds and refresh succeeds','Two different reports open'],0,'Testing both an allowed and a denied action verifies the access boundary.']
        ]
      },
      {
        id:'customer-workspace-setup',
        title:'Set Up a Customer Workspace',
        goal:'Configure and validate a pilot workspace using acceptance criteria.',
        scenario:'Northwind Studio wants a five-person pilot. Set up the workspace, test role access, and gather evidence for a launch decision.',
        topics:[
          ['Define a measurable acceptance criterion','Write down the owner, expected result, and evidence before configuring the workspace. Compare launch outcomes against that agreement.','Owner: Maya\nCriterion: five invited users can open the dashboard; only designated analysts can edit reports.'],
          ['Configure in a deliberate order','Set the workspace name, operating time zone, and first admin. Add pilot members with scoped roles. Use sample data to test the workflow before loading a full customer dataset.','Workspace settings → role assignments → sample records → role-based tests'],
          ['Capture evidence and decide','Record expected and observed results for each pilot check. Assign an owner and due date for failures. Continue to rollout once required checks pass and the customer approves the handoff.','Pilot check: Viewer attempts report edit\nExpected: denied · Observed: denied · Result: pass']
        ],
        evidence:["Workspace: Northwind Studio\nOperations: India\nFirst admin: Maya\nDaily report boundary: local midnight", "Pilot: five users\nFull export: 5,000 records\nSample: six fictional customer rows", "Pilot result\nDashboard access: 5/5 pass\nViewer edit: allowed\nExpected Viewer edit: denied"],
        practice:[
          ['Northwind’s operations team works in India and expects daily reports in local time. Which setup is appropriate?', ['Asia/Kolkata and a named customer admin','UTC and a shared admin password','An unnamed owner and the browser’s local setting'], 0, 'Use the customer’s agreed time zone and an accountable admin.'],
          ['What should you load before the pilot access checks?', ['The entire production export','A small set of representative sample records','An unrelated customer’s data'], 1, 'Representative sample records let you validate the workflow before full loading.'],
          ['All users can open the dashboard, but a Viewer can edit reports. What is the launch decision?', ['Launch and document the exception later','Give every user admin access','Hold rollout, correct the role, and retest'], 2, 'The access criterion failed, so resolve it and gather fresh evidence before rollout.']
        ],
        questions:[
          ['Which acceptance criterion is measurable?', ['The setup feels ready','All five pilot users can open the dashboard and only analysts can edit reports','People like the workspace name'],1,'The expected actions, roles, and pilot population are observable.'],
          ['Who should own the customer’s pilot approval?', ['An anonymous shared inbox','The provider’s infrastructure system','A named customer decision owner'],2,'A named owner can approve the outcome against the agreed criteria.'],
          ['What is suitable evidence for a Viewer permission test?', ['Expected and observed outcomes for a dashboard view and a report edit','A list of menu names','The date the account was purchased'],0,'Actual outcomes show that the service enforces the assigned role.'],
          ['A required access check fails. What should you record?', ['A launch announcement','The issue, owner, and next retest','The number of unused icons'],1,'A specific owner and retest make remediation trackable.'],
          ['When should Northwind proceed to broader rollout?', ['When the workspace name is chosen','When the first member is invited','When required checks pass and the decision owner approves'],2,'Pilot evidence and customer approval govern the move to rollout.']
        ]
      }
    ]
  },
  {
    id:'data-and-reporting',
    title:'Data Import and Reporting',
    summary:'Prepare a customer export, resolve import errors, and reconcile dashboard totals.',
    level:'Beginner',
    courses:[
      {
        id:'prepare-and-import-csv',
        title:'Prepare and Import a CSV',
        goal:'Find schema and formatting problems before importing customer records.',
        scenario:'Northwind Studio has a customer export to load into RelayDesk. Inspect the sample and prepare a dry run before committing the import.',
        topics:[
          ['Check the import contract','Match the target’s required fields and accepted formats. RelayDesk requires a stable ID, name, status, and ISO date. In this exercise, active and inactive are the accepted status values.','id,name,status,created_date\ncus_101,Northwind Studio,active,2026-11-28'],
          ['Protect CSV structure','A comma inside an unquoted field can shift values into the wrong columns. Quote fields containing a delimiter. Keep identifiers as text when a spreadsheet might convert them.','cus_102,"Maple, Inc.",inactive,2026-11-28'],
          ['Use a dry run','Validate without committing records. Read errors by row and field, correct a copy of the source, and rerun validation. Check accepted and rejected counts before importing.','Dry run: 3 rows checked · 2 valid · 1 invalid\nRow 3, status: value "enabled" is unsupported']
        ],
        evidence:["Header: id,name,status,created_date\nRow 2: cus_102,Maple, Inc.,inactive,2026-11-28\nValidator: expected 4 columns, found 5", "Target: created_date\nAccepted format: YYYY-MM-DD\nSource: 28/11/2026", "Dry run: 2 accepted, 1 rejected\nRow 3: status=enabled\nAccepted statuses: active, inactive"],
        practice:[
          ['Row 2 reads cus_102,Maple, Inc.,inactive,2026-11-28. How do you keep the company name in one field?', ['Remove the ID','Quote "Maple, Inc."','Add another column to every row'],1,'Quoting the name keeps its comma inside a single CSV field.'],
          ['The created_date value is 28/11/2026. RelayDesk accepts YYYY-MM-DD. Which value should replace it?', ['2026-11-28','2026-28-11','11/28/2026'],0,'2026-11-28 follows the target’s required date format.'],
          ['Dry run reports that one row has status "enabled". What should you do?', ['Commit the file and ignore the failure','Delete all status values','Confirm the correct mapping, update the value, and run validation again'],2,'Resolve the meaning of the unsupported value before importing a corrected file.']
        ],
        questions:[
          ['What should you inspect first when preparing an import?', ['The report color palette','The target’s required fields and accepted formats','The browser zoom level'],1,'The target contract defines the file requirements.'],
          ['How should an identifier such as 00123 be handled?', ['Keep it as text','Convert it to 123','Round it to the nearest ten'],0,'Text handling preserves the original identifier and leading zeros.'],
          ['How do you represent a name containing a delimiter in this CSV?', ['Add a second header row','Add a space before the delimiter','Quote the entire field'],2,'Quoting separates embedded delimiters from column delimiters.'],
          ['What does a dry run provide?', ['Validation results before records are committed','A guarantee that every dashboard is correct','A new production workspace'],0,'A dry run reports issues without committing the records.'],
          ['The dry run shows 8 accepted and 2 rejected. What is the best next action?', ['Mark all 10 as imported','Inspect the two rejected rows and rerun validation after correcting them','Remove the target schema'],1,'The rejected rows still require investigation and correction.']
        ]
      },
      {
        id:'field-mapping-duplicates',
        title:'Map Fields and Resolve Duplicate Records',
        goal:'Map source fields and choose a safe action for duplicate identities.',
        scenario:'Northwind is reimporting a corrected export. Decide which fields identify customers and how to handle conflicting rows before changing records.',
        topics:[
          ['Create a source-to-target mapping','Align fields by meaning and data type. For example, client_code can map to id, while account_state needs a value translation into the statuses RelayDesk accepts.','client_code → id\ncustomer_name → name\naccount_state Open → status active'],
          ['Use a stable identity','RelayDesk uses the customer ID to match a source record to an existing one. A shared customer name may refer to different businesses. Conflicting values on the same ID need investigation.','cus_104,Harbor Works\ncus_206,Harbor Works'],
          ['Choose an import strategy','Create-only adds new IDs and flags existing ones. Upsert updates matching IDs and creates missing ones. Confirm ownership of conflicting fields before upserting. Review a preview and retain the batch report.','ID cus_104 already exists\nCreate-only: reject duplicate · Upsert: update permitted fields']
        ],
        evidence:["Source client_code: cus_104 (stable)\nSource customer_name: Harbor Works\nSource account_state: Open\nTarget key: id", "cus_104 · Harbor Works · verified\ncus_206 · Harbor Works · verified", "Existing id=cus_104 · status=active\nImport id=cus_104 · status=inactive\nUpdate timestamp: unavailable"],
        practice:[
          ['Which source-to-target mapping identifies the same customer across loads?', ['customer_name → id','client_code → id','account_state → id'],1,'A stable customer code is the matching key.'],
          ['Two rows have the same name but different verified IDs. How should you treat them?', ['Keep separate records','Merge both into the earliest ID','Drop both records'],0,'Different verified IDs are evidence of distinct records.'],
          ['Two rows for cus_104 disagree on status and neither has a reliable update timestamp. What should you do?', ['Use the second row automatically','Give the second row a new ID','Hold the conflicting row for the data owner to resolve'],2,'An explicit review avoids overwriting the record with an unverified value.']
        ],
        questions:[
          ['What should guide a field mapping?', ['Similar meanings and compatible types','Identical column widths','Matching spreadsheet colors'],0,'Columns should represent the same business information.'],
          ['Which field is the strongest deduplication key in RelayDesk?', ['Name','Customer ID','Row position'],1,'The stable ID represents a customer across import batches.'],
          ['What can upsert do?', ['Only validate the header','Only skip existing customers','Update a matching ID and create an unmatched ID'],2,'Upsert combines update and insert behavior.'],
          ['Two rows share an ID but disagree on a field. What is the safest next step without an authoritative value?', ['Flag the conflict for review','Use either value at random','Create a duplicate customer with a made-up ID'],0,'Escalate the conflict rather than destroying information or inventing an identity.'],
          ['What gives you evidence of the effects of a planned upsert?', ['The upload icon','A preview with counts for creates, updates, and rejects','The report title'],1,'The preview shows which changes are expected before commit.']
        ]
      },
      {
        id:'dashboard-validation',
        title:'Build and Validate a Dashboard',
        goal:'Define a dashboard metric and reconcile it against the imported records.',
        scenario:'Northwind’s customer operations dashboard shows five active customers. The acceptance report expects three. Find the mismatch and show how you verified the corrected metric.',
        topics:[
          ['Define the metric and grain','A metric definition says what each count represents. A customer metric may count unique customer IDs. A row count may be larger when one customer has several events.','Active customers = count of distinct id where status = active'],
          ['Apply shared filters','Specify workspace, status, and reporting date consistently in both the dashboard and the comparison query. Record the time zone when date boundaries matter.','Workspace: Northwind · Status: active · Snapshot date: Nov 28'],
          ['Reconcile by record','Compare the displayed number to an independent list of IDs. Investigate rows present in only one result. Retest after correcting the metric and capture expected and observed counts.','Expected active IDs: cus_101, cus_103, cus_104\nExpected result: 3']
        ],
        evidence:["Event rows: cus_101, cus_101, cus_103, cus_104, cus_104\nMetric question: How many active customers?", "Source scope: Northwind · active\nDashboard scope: Northwind · all statuses", "Dashboard total: 3\nSource IDs: cus_101, cus_103, cus_104\nReconciliation requires checking the dashboard IDs."],
        practice:[
          ['The source has 5 event rows for 3 active customer IDs. Which aggregation matches the business question?', ['Count distinct active customer IDs','Count all event rows','Sum customer ID values'],0,'Distinct IDs align the aggregation to one count per customer.'],
          ['The source report excludes inactive customers. Which dashboard filter must match?', ['Name starts with N','Status equals active','Status equals any value'],1,'Apply the same status filter to both comparisons.'],
          ['After correction the dashboard shows 3. Which evidence confirms reconciliation?', ['A screenshot of the number alone','The total from a different workspace','The matching count and IDs under the same workspace and status filters'],2,'A matching list and count confirm that the dashboard includes the intended customers.']
        ],
        questions:[
          ['What is the grain of "distinct active customers"?', ['One customer ID per count','One dashboard per count','One event row per count'],0,'Each stable customer identity contributes at most one.'],
          ['When should you include the time zone in a validation query?', ['Only on the marketing page','When comparing date or day boundaries','Whenever the customer ID is numeric'],1,'The time zone sets which records fall within a reporting day.'],
          ['Which comparison makes reconciliation meaningful?', ['Different tenants and filters','Two screenshots with similar titles','The same workspace, filters, and reporting period'],2,'Comparisons should use the same scope and definition.'],
          ['Counts match but one customer ID differs. What should you do?', ['Investigate the mismatched IDs','Close the issue based on the equal totals','Change the title only'],0,'Equal counts can conceal different underlying records.'],
          ['What should the validation record include?', ['Only the time the dashboard was opened','Metric definition, filters, expected and observed results','The browser theme'],1,'These details let others reproduce the check.']
        ]
      }
    ]
  },
  {
    id:'troubleshooting',
    title:'Technical Troubleshooting',
    summary:'Reproduce customer issues, diagnose failures from evidence, and verify a fix.',
    level:'Beginner',
    courses:[
      {
        id:'reproduce-customer-issue',
        title:'Reproduce and Document a Customer Issue',
        goal:'Turn a vague support report into a reproducible case with traceable evidence.',
        scenario:'Northwind’s analyst reports that a report export is broken. Capture the conditions and assemble a support ticket another engineer can reproduce.',
        topics:[
          ['Clarify expected and observed behavior','Ask for the action, expected result, actual result, timestamp and time zone, scope, and affected role. Include the exact error message when available.','Expected: CSV download\nObserved: export returns HTTP 403 at 14:05 IST'],
          ['Control the test conditions','Use a safe test workspace and repeat the shortest steps that trigger the issue. Change one variable at a time. Compare the affected role with an intended working case.','Northwind test workspace → Analyst role → Active Customers → Export'],
          ['Record usable evidence','Include a request ID, sanitized output, affected users or workflows, and current workaround if one is verified. State what was observed and flag any hypothesis for follow-up.','Request req_7401 · Northwind test · Analyst · 403\nCustomer names and credentials removed']
        ],
        evidence:["Ticket NW-17\n\"Export broken.\"\nReport, role, timestamp, and error are missing.", "Workspace: Northwind test\nReport: Active Customers\nAffected role: Analyst\nKnown-good role: Admin", "Export request: req_7401\nHTTP 403 at 14:05 IST\nResponse trace includes a credential that must be removed."],
        practice:[
          ['The original message says "Export broken." Which follow-up gets the most actionable details?', ['Ask about role, report, steps, timestamp, and exact result','Ask which laptop brand they prefer','Ask them to reinstall immediately'],0,'These details identify the conditions and evidence for reproduction.'],
          ['Which test best checks a role-specific failure?', ['Try a different report, role, and view together','Run the same export as the Analyst and a known-good role in the same test workspace','Try on a different customer tenant with production data'],1,'Controlling the report and workspace isolates the role as a variable.'],
          ['Which attachment belongs in the ticket?', ['A screenshot with a visible bearer token','An unfiltered production data export','A sanitized response with status, timestamp, and request ID'],2,'A sanitized trace supports diagnosis without revealing credentials or records.']
        ],
        questions:[
          ['Which report is easiest to reproduce?', ['A list of steps with expected result, observed result, role, and workspace','The phrase "it failed"','A screenshot without context'],0,'Specific conditions and evidence allow someone else to rerun it.'],
          ['Why change one variable per test?', ['It creates more error messages','It helps attribute a change in outcome to that variable','It avoids recording results'],1,'Controlled tests make the relationship between a change and its result clearer.'],
          ['What helps correlate a customer request with application logs?', ['The customer’s password','The menu color','The request ID and time'],2,'A request ID and time help locate the relevant log entries.'],
          ['What should stay out of the support ticket?', ['Credential and customer record values that are unnecessary for diagnosis','Sanitized status code','Reproduction steps'],0,'Minimize exposure by sharing only needed evidence.'],
          ['How should you document a suspected cause?', ['As a confirmed fact','As a hypothesis with the evidence observed so far','As a closing note without a test'],1,'Clear labels separate confirmed observations from an explanation still under test.']
        ]
      },
      {
        id:'integration-log-diagnosis',
        title:'Diagnose a Failed Integration Using Logs',
        goal:'Correlate log entries and use evidence to test the most likely failure point.',
        scenario:'Northwind’s scheduled customer sync failed overnight. Use the trace from the last run to identify which step blocked it.',
        topics:[
          ['Reconstruct a timeline','Find the job run ID and gather related logs in time order. Use the timestamps and IDs to connect the scheduled job, outbound call, and next processing step.','02:00:00 job=sync_42 START\n02:00:01 job=sync_42 request=req_812 GET /v1/customers\n02:00:02 job=sync_42 request=req_812 status=401'],
          ['Locate the failure boundary','Identify what completed before the first failure. In the RelayDesk scenario, the call reached the API, and authentication was rejected before records were returned. Start with the credential configuration for that job.','Run sync_42: fetch failed · parse not started · write not started'],
          ['Test the hypothesis','Find a supporting observation and run a controlled check. For a suspected expired credential, look for expiry metadata in the approved credential system, then run a test with a valid credential. Compare the old and new traces.','req_812: 401 with previous credential\nreq_813: 200 with replacement test credential']
        ],
        evidence:["02:00:00 job=sync_42 START\n02:00:01 job=sync_42 req=req_812 GET\n02:00:02 job=other_19 req=req_900 503\n02:00:02 job=sync_42 req=req_812 401", "sync_42 FETCH: 401\nPARSE: not started\nWRITE: not started", "Hypothesis: invalid job credential\nControl: same workspace, endpoint, filters, and test dataset"],
        practice:[
          ['The scheduled job’s ID is sync_42. Which log entries belong to the trace?', ['Entries sharing job=sync_42 and its request ID','All errors from every workspace','Only the newest log entry'],0,'Filter by correlated identifiers to isolate the relevant run.'],
          ['The first failure is a 401 response and parsing never started. What’s the most useful hypothesis?', ['The dashboard color is invalid','The job credential is missing, expired, or otherwise invalid','The data lost formatting during parsing'],1,'The fetch failed at authentication, so investigate credentials first.'],
          ['Which controlled test best checks the hypothesis?', ['Disable permissions for the entire workspace','Change the credential, the endpoint, and the dataset at once','Repeat the same test-workspace request with a verified valid job credential'],2,'Changing only the credential lets you test whether it explains the failure.']
        ],
        questions:[
          ['Which signal helps connect a scheduled job to its outgoing request?', ['A shared run ID or correlated request ID','The user’s display name','The dashboard total alone'],0,'Correlation IDs connect related events across system components.'],
          ['A 401 occurs before the parser starts. Which area should you examine first?', ['CSV field mapping','Authentication for the outgoing request','Dashboard calculation'],1,'A 401 points to missing or invalid authentication credentials.'],
          ['Which observation best supports the credential hypothesis?', ['Several dashboards look similar','The job was created yesterday','The unchanged request succeeds when run with a verified valid credential'],2,'Changing only the credential ties the different outcome to authentication.'],
          ['Why order logs by time?', ['To see what happened before and after the first failure','To prevent all retried jobs','To delete the oldest entry'],0,'A timeline helps identify the first observed failure and its downstream effects.'],
          ['What evidence should you retain for follow-up?', ['Only an unsanitized token','Relevant job and request IDs, timestamps, and sanitized status details','All customer records'],1,'The correlation and status evidence are sufficient to continue diagnosis.']
        ]
      },
      {
        id:'verify-and-communicate-fix',
        title:'Confirm a Fix and Write a Customer Update',
        goal:'Verify recovery against the original issue and communicate the outcome.',
        scenario:'Northwind’s sync credential was rotated. Confirm whether the integration recovered and prepare a concise customer-facing update.',
        topics:[
          ['Retest the original behavior','Repeat the same steps and expected result from the ticket. Validate each workflow outcome, including the records written or displayed. A successful API response confirms only that step.','Retest sync_43: fetch 200 · parse 5/5 · write 5/5'],
          ['Run focused regression checks','Verify an adjacent workflow that could be affected. For a sync retry, run it again and confirm repeat processing produces the intended update without creating duplicate rows. Verify the next scheduled run when scheduling was part of the issue.','Retry run: 5 updates · 0 duplicates'],
          ['Write an evidence-based update','State the customer impact, action taken, verified result, and any remaining follow-up. Omit internal guesses and secrets. Distinguish what is fixed from what you are monitoring.','Your sync was delayed. We updated its credential and verified all five records synced. We will check the next scheduled run.']
        ],
        evidence:["Ticket NW-18: five customer records delayed\nPost-fix trace: FETCH 200 · WRITE result missing", "Manual rerun: five records written\nIntegration behavior: retry on transient error\nExpected result: no duplicate customer IDs", "Manual rerun: five records written\nCredential: updated\nNext scheduled run: pending"],
        practice:[
          ['A rerun returned 200, but there is no write result in the logs. What should you do before closing the issue?', ['Confirm that the expected records were written','Close the ticket based on the HTTP status','Send the job credential to the customer'],0,'The original issue is fully verified only after the downstream result is confirmed.'],
          ['The integration may retry after a temporary failure. Which regression check matters most?', ['Change the report color','Repeat the sync and check that customer records are not duplicated','Delete all imported rows'],1,'A repeat run should preserve the intended record count and identity.'],
          ['The manual rerun wrote all 5 records and the next scheduled run is pending. Which update is accurate?', ['The integration will never fail again','We fixed everything, no further details available','The rerun synced all five records. We will verify the next scheduled run.'],2,'This update reports what was verified and identifies the remaining follow-up.']
        ],
        questions:[
          ['What should a fix verification reproduce?', ['The original steps and expected outcome','An unrelated successful request','A completely different workflow'],0,'Use the original case to show that the customer-facing problem is resolved.'],
          ['Why check the final record count after receiving 200?', ['A status code shows how many records were written','A successful response does not prove later processing succeeded','The count determines the browser’s role'],1,'A fetch response and the downstream write outcome measure different steps.'],
          ['Which is a focused regression check after fixing a scheduled sync?', ['Reset every unrelated integration','Open the academy catalog','Rerun the same input and verify that it creates no duplicates'],2,'A repeat run tests the relevant adjacent behavior.'],
          ['What belongs in the customer-facing update?', ['Impact, action taken, verified result, and follow-up','All internal credentials','Every hypothesis from the incident'],0,'The customer needs confirmed, actionable information.'],
          ['How should you describe a next scheduled run that has not happened?', ['Report it as successful','State it is pending and describe how it will be verified','Exclude it when the customer needs to know'],1,'An accurate update distinguishes verified outcomes from future checks.']
        ]
      }
    ]
  }
];
