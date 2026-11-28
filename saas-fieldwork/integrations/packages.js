// Shared catalog for the academy, path pages, and SCORM player.
const academyScormPackages = new Map([
  ['first-request', 'Launchpad_01_first_request_SCORM12.zip'],
  ['json-and-pagination', 'Launchpad_02_json_and_pagination_SCORM12.zip'],
  ['webhook-lab', 'Launchpad_03_webhook_lab_SCORM12.zip'],
  ['how-saas-works', 'Launchpad_Foundations_01_How_SaaS_Works.zip'],
  ['workspace-permissions', 'Launchpad_Foundations_02_Workspace_Permissions.zip'],
  ['customer-workspace-setup', 'Launchpad_Foundations_03_Customer_Workspace_Setup.zip'],
  ['prepare-and-import-csv', 'Launchpad_Data_01_Prepare_and_Import_CSV.zip'],
  ['field-mapping-duplicates', 'Launchpad_Data_02_Field_Mapping_and_Duplicates.zip'],
  ['dashboard-validation', 'Launchpad_Data_03_Dashboard_Validation.zip'],
  ['reproduce-customer-issue', 'Launchpad_Troubleshooting_01_Reproduce_Customer_Issue.zip'],
  ['integration-log-diagnosis', 'Launchpad_Troubleshooting_02_Integration_Log_Diagnosis.zip'],
  ['verify-and-communicate-fix', 'Launchpad_Troubleshooting_03_Verify_and_Communicate_Fix.zip']
]);
const academyProgressKey = id => 'launchpad-integrations-v1:' + id;
