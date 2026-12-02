const narration = {
  "1-instructor": [
    "Imagine the shift handover. Two people are looking at the same pump, but their pressure readings seem to disagree. Before you report a fault, check what each reading measures.",
    "The reference and unit make the values comparable. Then ask where the reading came from and what changed along the way. An archive may hold a summary of the original signal.",
    "By the end, you will map the flow of plant data and decide which sources can support a reliability study."
  ],
  "1-demo": [
    "The tag list identifies a gauge reading. Convert one point five bar to one hundred and fifty kilopascals. It is still a gauge value.",
    "Using the stated atmospheric pressure of one hundred and one point three kilopascals, add the atmospheric pressure. The result is two hundred and fifty one point three kilopascals absolute.",
    "Document the conversion and the atmospheric pressure assumption. Make sure the observations refer to the same condition before reporting agreement."
  ],
  "2-instructor": [
    "A compressor trips. The historian, operator alarms and maintenance system each describe it differently. The timestamp in one record might be when the equipment stopped, and in another when someone responded.",
    "A good source list explains what each record can tell you. Keep identifiers and quality codes attached, and capture the equipment each source describes.",
    "A messaging protocol moves data. A file format represents it. In the lab, you will inventory the plant bundle and compare two file representations."
  ],
  "2-demo": [
    "Open the sample work orders. The maintenance note gives you a clue. The work time helps place it in context, but it does not tell you precisely when the noise began.",
    "Match the work order and historian tag inventory using the stable asset identifier. Keep both event times so their meanings remain visible.",
    "In the source inventory, record maintenance work time separately from fault onset. Ask for operator observations if the date will become a training label."
  ],
  "3-instructor": [
    "A reliability engineer can review trends tomorrow morning. An operator may need an alarm in seconds. Ask how soon each person must act before choosing a processing pattern.",
    "When summarizing a time series, store a clear timestamp, keep coverage counts, and set a limit on how far back the pipeline can borrow a process load value.",
    "The output matters only if someone can recreate it. Your lab ends with a dataset and enough instructions for a colleague to run the process."
  ],
  "3-demo": [
    "At nine eighteen, the nearest earlier load reading is from nine o’clock. The reading is eighteen minutes old.",
    "There is another reading two minutes later. It would be available in hindsight, but the alignment uses only readings observed at the time or earlier.",
    "The prior reading is too old and the upcoming reading is in the future. Keep the joined value empty and record it as unmatched."
  ],
  "4-instructor": [
    "Imagine replacing the physical pump on a skid. The location label can stay on the diagram while the pump and its maintenance history change.",
    "A stable equipment identifier connects readings and work orders. Start and end dates help you attach the correct context when an equipment assignment changes.",
    "You will build a small model that shows which signals belong to an asset and which operating mode applied during maintenance."
  ],
  "4-demo": [
    "Start with the stable equipment identifier. The current tag name is a descriptive field. Store the source tag and engineering unit in the time series table.",
    "Link the work order to the same asset record. Then use the work time to find an operating event whose time interval contains it.",
    "Before adding the list of tags, check that each work order appears once. An asset may have multiple tags, so joining them directly can multiply the rows."
  ],
  "5-instructor": [
    "A flow signal repeats for half an hour. The pump might be running steadily, or the sensor might be sending a held value. A flatline flag tells you what to investigate.",
    "Check how the equipment was running, what the source quality code says, and whether another signal or log supports your interpretation.",
    "Your quality report should show who can verify a defect, how you handled it, and how many records your rule evaluated."
  ],
  "5-demo": [
    "In the simulated historian data, the vibration value repeats. A variation rule flags the affected window.",
    "This segment also carries a substituted quality code. Keep the original rows. Mark the repeated value and its quality so downstream users can see what happened.",
    "Record how you defined an eligible window and how many passed. With a documented denominator a process engineer can rerun the check and compare results."
  ]
};
