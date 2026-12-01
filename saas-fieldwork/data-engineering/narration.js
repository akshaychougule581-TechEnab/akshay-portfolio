'use strict';
const narration = {
  "instructor": [
    "The dashboard says one hundred percent. Did everyone really finish the course?",
    "A data pipeline checks the records before the report uses them. Let's look at two checks.",
    "An enrollment tells you who signed up. A completion event tells you what the system recorded.",
    "The system might send two events for one enrollment. In this report, that counts as one completion.",
    "First, count each enrollment once. Second, check that each enrollment is on our list.",
    "Set aside any event that doesn't match the list. It stays available for review.",
    "Divide the number of valid completions by the number of eligible enrollments.",
    "In the next video, you'll see why five events count as just three completions."
  ],
  "demo": [
    "With both checks off, the report counts five events. Five out of five gives one hundred percent.",
    "Look at the first two rows. They have the same enrollment number.",
    "Turn on the first check. The repeat event is excluded. Four out of five gives eighty percent.",
    "Now look at the fourth row. Its enrollment is outside our group.",
    "Turn on the second check. Now the fourth row is excluded too.",
    "Three eligible people finished out of five. The verified result is sixty percent. Now try both checks yourself."
  ],
  "batch-lesson": [
    "A checkpoint tells the next run where to start. Read records after the saved offset. Save the new checkpoint only when the write succeeds.",
    "Use a stable event ID as the unique key. If the same event arrives again, the report should still count it once.",
    "Run the same batch twice. If the target still contains the same two event IDs, your replay is idempotent for this input."
  ],
  "batch-demo": [
    "Start with checkpoint one hundred twenty. The next batch has two records. Write both, then save the new checkpoint.",
    "Now replay the same two records. A plain append would count four rows. The unique key keeps the target at two.",
    "Check the target and the checkpoint. We have two events and offset one hundred twenty-two. Now try that in the lab."
  ],
  "stream-lesson": [
    "A learner answered at ten fourteen. The system got the answer two minutes later. Event time keeps that answer in the right class window.",
    "The first dashboard total can be provisional. Let late events update it for a short time. Keep later arrivals for review.",
    "If a valid event misses the deadline, replay the affected window. Deduplicate first. Then compare the new dashboard total with the source."
  ],
  "stream-demo": [
    "The dashboard shows one incorrect answer. Two more answers were sent during that window but arrived late.",
    "Allow two minutes after the window closes. The answer received at ten sixteen counts. The answer at ten twenty is saved for backfill.",
    "Replay the affected window using the event IDs. The dashboard should show three unique incorrect answers. Compare that with the source."
  ]
};
