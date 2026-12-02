'use strict';

const fieldNotes = [
  [
    ['Pressure references','Gauge pressure is relative to ambient pressure. Absolute pressure is relative to vacuum. One bar equals 100 kPa. Compare values at the same location and time after normalizing units and reference.'],
    ['Sample, archive, export','Record the sampling interval at the device, the archive policy and the export mode. A chart of interpolated values may look complete even when the raw observations are sparse. Keep these details in the source inventory.'],
    ['Use-case readiness','Check coverage, history length, labels, asset context and permission. Quality prediction may rely on late lab results. Energy analysis needs meters and load aligned in time. A maintenance assistant needs current documents linked to equipment.']
  ],
  [
    ['Read a historian row','In the fixture, timestamp_utc is the observation time. value is the vibration reading, unit says how it was measured and quality indicates whether it was substituted. Keep these fields together throughout extraction.'],
    ['What a maintenance record proves','A corrective order shows that a technician performed work. A diagnosis, the onset time and the equipment state may require operator notes or inspection evidence. Distinguish each kind of timestamp in your inventory.'],
    ['Equipment and location','PU-A identifies a position in the plant. P-101 identifies one physical pump. S-101 identifies its seal. Record equipment assignments with effective dates if replacements matter to your study.'],
    ['Format comparison','Profile both copies using the same machine and query. Record rows, selected columns, file size and elapsed time. For a repeatable timing comparison, state whether the run used a warm filesystem cache.']
  ],
  [
    ['Decision worksheet','For each consumer, state the decision, tolerated delay, input volume and cost of missing a result. Include how you would replay data after a failure. A short scheduled batch can meet some requirements that sound real-time.'],
    ['Sorting and timestamps','For an as-of join, sort both inputs by time and preserve the equipment identifier. Use UTC in storage and select the local zone for display. Inspect the source’s time-zone assumptions before localizing naive timestamps.'],
    ['Partition choices','Filter on the field most queries use. Daily partitions are useful when reports read short ranges of a large history. Inspect the number and average size of resulting files before adding another partition key.'],
    ['Reproduction checklist','List the runtime and dependency versions, input files, output locations and command. Start with a clean checkout. Run the command twice and confirm outputs remain consistent. Keep local credentials and large datasets outside version control.']
  ],
  [
    ['Write down the grain','Example: one asset per stable ID, one tag per time series, one work order per record, one event per operating interval. Declare the keys alongside the schema so reviewers can spot joins that multiply rows.'],
    ['Model changes over time','Use start-inclusive and end-exclusive intervals for effective assignments so a timestamp on a boundary maps once. Flag overlaps as a modeling defect and retain unknown operating modes where no interval covers the event.'],
    ['Use a standard in context','Use ISA-95 terminology for the sample plant hierarchy, and use ISA-88 terminology where batch recipes or phases matter. Add local attributes such as criticality or an instrument’s engineering range when they support a defined analysis.']
  ],
  [
    ['Defect investigation','Inspect sample intervals for gaps, a range and neighbor comparison for spikes, a reference signal for drift and within-window variation for flatlines. A unit change may produce a persistent scale shift. Check quality flags before treating repeated values as observed data.'],
    ['Report a denominator','For a duplicate rule, divide rows flagged by rows evaluated at the documented grain. For a flatline rule, count eligible windows. Include observed defects kept for review separately from corrections or exclusions.']
  ]
];

const formativeChecks = [
  [
    ['Both readings are in kPa but use different references. Can you compare their numbers directly?', ['Yes, because the unit matches','First normalize the pressure reference'],1,'A matching unit is only one part of the comparison.'],
    ['Which question should you ask about a historian export?', ['Was it raw, sampled or interpolated?','Does the filename match the site logo?'],0,'The export mode determines what each observation represents.'],
    ['Which source helps confirm prior seal repairs?', ['A file-size report','A maintenance work order linked to the pump'],1,'The work order adds equipment-specific maintenance history.']
  ],
  [
    ['Can a substituted reading appear within the normal value range?', ['Yes, inspect the quality code','No, it always falls outside range'],0,'A held value can look plausible.'],
    ['Which date best anchors a failure onset label?', ['A verified observation of the failure','The work order’s closing date by default'],0,'A closing date can occur after the failure and should be treated as a different event.'],
    ['What should PU-A represent in the model?', ['The specific pump permanently','A functional location with a history of installed equipment'],1,'A location can persist through replacements.'],
    ['Which pair separates transport from storage?', ['MQTT for transport, Parquet for analytical storage','CSV for transport, Modbus as a stored analytics format'],0,'The protocol moves messages. Parquet stores tabular values.']
  ],
  [
    ['A daily report needs figures by start of shift. What is the first design input?', ['Its delivery deadline','A particular streaming framework'],0,'Use the deadline to determine acceptable latency.'],
    ['An empty one-minute interval has no measurements. What should its mean be?', ['Zero','Missing, with zero samples'],1,'Zero would assert a measured value.'],
    ['Which evidence supports daily partitioning?', ['Most queries filter by day and resulting files are large enough','The plant name has five letters'],0,'Partitioning should match access patterns and volume.'],
    ['What test checks for hidden local dependencies?', ['Run in the current notebook again','Run the documented command from a clean checkout'],1,'A clean checkout helps reveal missing setup and input assumptions.']
  ],
  [
    ['What should the time-series record use to reference equipment?', ['A stable asset key','The asset’s current display label'],0,'Stable keys keep history linked through renames.'],
    ['Two operating mode intervals overlap at a work-order time. What should you do?', ['Arbitrarily choose the first row','Flag the overlap and resolve ambiguity'],1,'An arbitrary match can silently assign the wrong operating context.'],
    ['Where would batch-phase vocabulary be useful?', ['Linking a temperature excursion to a recipe phase','Choosing a CSV line ending'],0,'The phase gives the reading context within the batch process.']
  ],
  [
    ['A low-variation trace looks suspicious. Is that enough to confirm a frozen sensor?', ['Yes, remove all points automatically','No. Flag and investigate with independent context'],1,'A steady process can also produce low variation.'],
    ['What is a useful denominator for a flatline check?', ['Eligible windows evaluated by the rule','The number of source files regardless of coverage'],0,'Specify eligible windows so the result can be replicated.']
  ]
];
