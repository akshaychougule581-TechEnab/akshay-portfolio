'use strict';

const paths = {
  beginner: {
    label:'Beginner',
    title:'From quiz answers to a reliable report',
    summary:'Choose batch or stream processing, trace an answer through a pipeline, and catch bad records before they reach a dashboard.',
    time:'20–25 min',
    concepts:[
      {
        title:'It’s 10:15 AM. The class is still in progress.',
        intro:'The Academy manager needs an attendance summary at the end of the day. Meanwhile, several learners have just missed the same quiz question. The instructor wants to explain it again before the class moves on.',
        questions:[
          ['Which approach fits the instructor’s decision?', ['Batch processing at the end of the day','Stream processing as answers arrive'], 1, 'The instructor needs feedback while there is time to reteach the question. A day-end batch fits the manager’s attendance summary.']
        ],
        detail:'Start with the decision and ask how quickly it needs data. A scheduled batch processes a set of records together. Stream processing handles arriving records continuously, though the dashboard can still have a delay. Teams often use both: scheduled summaries for planning, and updates during live operations.'
      },
      {
        title:'What is a data pipeline?',
        intro:'Think of a school report card. Teachers record marks, someone checks for missing entries, totals are calculated, and the report reaches the parent. Each step hands its result to the next.',
        table:{headers:['Step','What happens in Fieldwork'], rows:[
          ['Collect','The quiz app records each answer.'],
          ['Check','The pipeline checks that each answer has a question ID.'],
          ['Prepare','The pipeline groups answers by question and counts incorrect responses.'],
          ['Deliver','The dashboard shows the instructor which questions learners found difficult.']
        ]},
        detail:'A pipeline describes the steps that move and prepare data. Batch and stream describe how those steps handle incoming records.',
        questions:[['An incorrect answer has no question ID. Where should it be caught?', ['Deliver','Check','Prepare'], 1, 'The Check step catches the missing ID before aggregation. Guessing the ID could send the instructor to the wrong question.']]
      },
      {
        title:'Completeness and validity',
        intro:'A school uses buses 1 through 5. A blank bus number is a missing value. Bus 9 is a present value that violates the rules.',
        table:{headers:['Check','What it asks','Bus example'], rows:[
          ['Completeness','Is the required value present?','A blank bus number fails.'],
          ['Validity','Is the value allowed?','Bus 9 fails.']
        ]},
        questions:[['The quiz has questions Q1 through Q10. What happens to Q17?', ['It passes both checks.','It fails completeness only.','It passes completeness and fails validity.'], 2, 'Q17 is present, so completeness passes. It is outside the allowed list, so validity fails.']]
      }
    ],
    videos:[
      ['instructor','Why a pipeline checks records','on-screen-instructor','instructor.jpg'],
      ['demo','Worked demo · Verify a completion report','clear-voice','demo.jpg']
    ],
    labTitle:'Find the question to reteach',
    labIntro:'The answer feed contains two data problems. Apply checks so the instructor sees only real questions. Keep rejected answers visible for investigation.',
    flow:['Raw answers','Checked answers','Incorrect totals','Instructor dashboard'],
    quiz:[
      ['When is a day-end batch appropriate?', ['When the instructor must react during class','When the manager can wait for the daily summary','Whenever any data arrives'], 1, 'The daily summary can wait. Match the processing method to when the decision must be made.'],
      ['Which pipeline step groups valid answers by question?', ['Collect','Check','Prepare'], 2, 'Prepare turns valid records into counts that the dashboard can use.'],
      ['A record contains no question ID. Which check fails first?', ['Completeness','Validity against the quiz IDs','The dashboard layout'], 0, 'The required field is missing. Check for presence before looking up allowed IDs.'],
      ['What belongs on the instructor’s dashboard after both checks?', ['Q17 · 1 incorrect','Unknown question · 1 incorrect','Q4 · 2 incorrect'], 2, 'Q4 is a valid quiz question and has two incorrect answers.']
    ]
  },
  intermediate: {
    label:'Intermediate',
    title:'Build a batch job you can safely rerun',
    summary:'Process new quiz events, protect the destination from duplicates, and test what happens when a write fails.',
    time:'25–30 min',
    concepts:[
      {
        title:'A daily report should pick up where it left off',
        intro:'At first, the manager exported the entire quiz history every evening. That was easy for one class. As the Academy grew, rereading every record became unnecessary. The first improvement is to remember what has already been processed.',
        table:{headers:['Input','Meaning'], rows:[
          ['Checkpoint 120','Source offsets up to 120 were written successfully.'],
          ['Offsets 121 and 122','These two new events still need to be written.']
        ]},
        questions:[['Which records should the next incremental run read?', ['Offsets after 120','Only offset 120','Every record since the first class'], 0, 'The checkpoint marks the last committed source position. Read records after that position.']]
      },
      {
        title:'A retry must not inflate the report',
        intro:'Think of scanning a ticket at a gate. If the scanner retries the same ticket, the attendance total should remain one. A stable event ID serves the same purpose in a data pipeline.',
        detail:'Idempotent here means replaying the same source batch leaves the destination’s logical result unchanged. The SQL example requires a unique constraint on event_id and assumes a replay is an exact duplicate.',
        code:'INSERT INTO quiz_events (event_id, question_id, is_correct)\nSELECT event_id, question_id, is_correct FROM staged_events\nON CONFLICT (event_id) DO NOTHING;',
        questions:[['Which key should you use for a table with one row per answer event?', ['The learner’s first name','The question ID','The source event ID'], 2, 'Multiple learners can answer the same question. The source event ID identifies the event that may arrive again.']]
      },
      {
        title:'Commit the checkpoint after a successful write',
        intro:'If you mark an assignment as delivered before sending it, a failed send can disappear from your to-do list. Advancing a checkpoint too early can similarly skip rows on a retry.',
        detail:'This simulation uses one batch and a simple destination. A production implementation can commit the write and checkpoint together where supported, or rely on an idempotent destination so a replay after failure is safe.',
        questions:[['The destination write failed. What should the checkpoint say?', ['122, because the rows were read','120, because the rows were not committed','0, regardless of prior success'], 1, 'Keep 120 so the next run can retry the missing records.']]
      }
    ],
    videos:[['batch-lesson','Checkpoints and repeatable writes','on-screen-instructor','batch-lesson.jpg'],['batch-demo','Worked demo · Replay the same batch']],
    labTitle:'Recover a failed write, then replay the batch',
    labIntro:'You have two source rows after checkpoint 120. Pick a write rule and a checkpoint rule. Simulate a failure first, then recover and replay the input to prove the report stays at two unique events.',
    flow:['New source rows','Write by event ID','Save checkpoint','Verify replay'],
    sources:[['PostgreSQL · INSERT and ON CONFLICT','https://www.postgresql.org/docs/current/sql-insert.html']],
    quiz:[
      ['What makes this load incremental?', ['It renders a chart.','It reads new offsets after a checkpoint.','It reruns the whole table every time.'], 1, 'The checkpoint limits which source records the normal run reads.'],
      ['A replay delivered EV-121 again. Which result is correct?', ['One destination row for EV-121','Two destination rows for EV-121','No destination row for EV-121'], 0, 'The stable key lets the destination recognize the repeated source record.'],
      ['What can happen if the checkpoint advances before a failed write?', ['A retry can skip the unwritten rows.','The destination automatically recovers the rows.','Only the report title changes.'], 0, 'The next run trusts the checkpoint. It may skip records the destination never received.'],
      ['Which evidence proves this exercise is complete?', ['Two rows and checkpoint 122 after one initial run only','Four rows and checkpoint 122 after replay','Two unique rows and checkpoint 122 even after replay'], 2, 'Verify the final key count and checkpoint after replay to prove the batch is safe to rerun.']
    ]
  },
  advanced: {
    label:'Advanced',
    title:'Recover a streaming dashboard after late events',
    summary:'Distinguish event time from arrival time, choose a lateness policy, and backfill and reconcile an affected window.',
    time:'30–35 min',
    concepts:[
      {
        title:'Which clock represents the learner’s action?',
        intro:'The instructor starts with live counts because they need immediate feedback. As more learners join remotely, some answers reach the server late. The dashboard must distinguish when the learner answered from when the system received the answer.',
        table:{headers:['Clock','Example'], rows:[
          ['Event time','The learner submits the answer at 10:14.'],
          ['Arrival time','The system receives it at 10:16.'],
          ['Class window','The instructor wants answers submitted from 10:10 up to, but excluding, 10:15.']
        ]},
        questions:[['Which clock places the 10:14 answer in the instructor’s class window?', ['Arrival time','Event time','The time you refresh the dashboard'], 1, 'Use the time the answer happened to decide which class window it belongs to.']]
      },
      {
        title:'A live total may be provisional',
        intro:'Think of taking attendance before all the buses arrive. A quick count helps you start class, but you may update it when a late bus arrives.',
        detail:'In stream processing, a watermark estimates how far event-time processing has progressed. Allowed lateness controls how long past the relevant watermark boundary a system can still accept late updates. The lab uses a simplified wall-clock deadline so you can see the trade-off without configuring a streaming engine.',
        questions:[['The simulator’s 10:15 window allows two minutes for late arrivals. What happens to a matching event arriving at 10:20?', ['It updates the live total immediately.','It belongs to a different class window.','It is retained for recovery after the live deadline.'], 2, 'It belongs to the original window by event time, but arrives after the lab’s 10:17 deadline.']]
      },
      {
        title:'Backfill the smallest affected window',
        intro:'A backfill reprocesses historical data for a defined period. If one quiz window is wrong, replay that window from retained source events and check the result against an independent count.',
        detail:'Deduplicate by stable event ID, include valid late records, and reconcile unique source IDs with the corrected dashboard. A useful alert shows which window and source counts disagree.',
        questions:[['What is the best evidence that the corrected window is right?', ['The dashboard refreshed.','Its unique event IDs match the retained source for the window.','The job ran longer than before.'], 1, 'Matching IDs verifies what was counted. A successful job alone cannot show whether the right records were included.']]
      }
    ],
    videos:[['stream-lesson','Event time and late data','on-screen-instructor','stream-lesson.jpg'],['stream-demo','Worked demo · Restore a missing answer']],
    labTitle:'Correct the 10:10 class window',
    labIntro:'The dashboard is missing an incorrect answer. Use event time and a two-minute live deadline, then replay the affected window with a stable event key to reconcile it.',
    flow:['Provisional total','Retained late events','Window backfill','Source reconciliation'],
    sources:[['Apache Beam · Watermarks and late data','https://beam.apache.org/documentation/programming-guide/#watermarks-and-late-data']],
    quiz:[
      ['An answer was submitted at 10:14 and received at 10:16. Which window should count it?', ['The 10:10–10:15 event-time window','Only the window when it was received','Every currently open window'], 0, 'The report groups answers by when the learner submitted them.'],
      ['Why publish a provisional total?', ['To guarantee no answer arrives late','To give the instructor useful feedback now and allow later corrections','To avoid keeping any source records'], 1, 'Fast feedback helps during class. A correction policy handles records that arrive later.'],
      ['Why retain an answer beyond the live deadline?', ['To replay and correct its original window','To move it into a random later window','To count it twice'], 0, 'Retained source events allow you to backfill the affected window.'],
      ['What was the verified backfill total?', ['Two events','Four deliveries','Three unique events'], 2, 'The affected window contains A1, B2, and C3. The duplicate B2 delivery is counted once.']
    ]
  }
};
