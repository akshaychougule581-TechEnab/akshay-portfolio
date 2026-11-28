// Digests point to existing embedded-player attempts for the published packages.
const academyPackageDigests = new Map([
  ['first-request', 'b5cfe2279238694cfbb75d38b0b89222b13a1ad6db1b32ce9e9b3c9cf44128a0'],
  ['json-and-pagination', 'a9a206fd1f05f1fa89fca26678296ffc62ba03f94f01986f16fb0b5f8aa198c9'],
  ['webhook-lab', '13d38492934f9df9c5a2fe6ef8f8bf7151580a5c1e0caa2454f09baeccfae64d'],
  ['how-saas-works', '4a7daf038d83eaa2f549688fbb42d4e2b30885bcf701bd2287af23e0f2f65879'],
  ['workspace-permissions', '4e40c8214e6171f53a6753335f66b735a4229dc91206e3ae1ded477a97b55c2e'],
  ['customer-workspace-setup', '34d1990178cda448126b9eaf64085fd8c2ae63df3e560c3d56ac81436c9b1b45'],
  ['prepare-and-import-csv', 'd599182de1f1fb65ae0e17050a01a3a3e588661cc39ecc594685e8f97ca18485'],
  ['field-mapping-duplicates', '3a48bf30fc4adba62fb7963487ebc3620fa3400eb24f30a5be323396df40bca3'],
  ['dashboard-validation', 'ad484501e7e6ba7b10ade6de7c93e392ed12444ed1e45ffd3da79da04a7c38d8'],
  ['reproduce-customer-issue', 'd931733a849ae857dec761fafb714d645f27c8fffbd973b735d285c6cc1dcf61'],
  ['integration-log-diagnosis', '39f15a98d9bef60c6e8f5725fc917e6db42ce952cd589dc4ca7d9a052408a2c8'],
  ['verify-and-communicate-fix', 'b60c970c953743b5fb035c705257be8220357356cb343efda18ea2cd6df2949d'],
]);

// The renamed packages share the attempt history of their original, byte-matched releases.
const academyPackageDigestAliases = new Map([
  ['9241433be2b37131327d1680cc2ca14090ec968e4c60a5bfd30469d75d918b4b', 'b5cfe2279238694cfbb75d38b0b89222b13a1ad6db1b32ce9e9b3c9cf44128a0'],
  ['c0cb426ea4ea8319181dde4ad12247930d6b352af5a86e43821b9fe0416b7669', 'a9a206fd1f05f1fa89fca26678296ffc62ba03f94f01986f16fb0b5f8aa198c9'],
  ['679b2ddce5f0c809d5d90d107ea9a42cceb973d85e4abd3e0024e1ce1483d324', '13d38492934f9df9c5a2fe6ef8f8bf7151580a5c1e0caa2454f09baeccfae64d'],
  ['f4d198825931021613f77c0d66bfb2040f28aca05e65071b9ee927d4b24e32a4', '4a7daf038d83eaa2f549688fbb42d4e2b30885bcf701bd2287af23e0f2f65879'],
  ['1ec23bbc192c8e0e64b9e40d941bbdee9c66c51e95e8d8df33dba93f546dd23b', '4e40c8214e6171f53a6753335f66b735a4229dc91206e3ae1ded477a97b55c2e'],
  ['d3e2a584f5206dcf460ee4c2a165ae8026d338cf2dd5f99d42ade7c8805097f9', '34d1990178cda448126b9eaf64085fd8c2ae63df3e560c3d56ac81436c9b1b45'],
  ['f0e01464abac0ab2debb694781192e05e79db488364089a9102a99e8615523e6', 'd599182de1f1fb65ae0e17050a01a3a3e588661cc39ecc594685e8f97ca18485'],
  ['cb498cefe8ba36754be76c1cde0639045531df60a420c740779071434b4d7168', '3a48bf30fc4adba62fb7963487ebc3620fa3400eb24f30a5be323396df40bca3'],
  ['7897b740f0ee4686e83ad123439f174bc391ff55ca14634446e335d18d099210', 'ad484501e7e6ba7b10ade6de7c93e392ed12444ed1e45ffd3da79da04a7c38d8'],
  ['b94bc1090c04af2f03198a80e9b73e4f7489f4301bfb45ae542ea48731b7b86d', 'd931733a849ae857dec761fafb714d645f27c8fffbd973b735d285c6cc1dcf61'],
  ['c91f329eca90c569921916b353591e3bb93a16a8353b3dfbd95f48208ef675dc', '39f15a98d9bef60c6e8f5725fc917e6db42ce952cd589dc4ca7d9a052408a2c8'],
  ['e0a1dd8ae986304479dcb3ca3378504c2a87048082cce45c8a491c61553772b1', 'b60c970c953743b5fb035c705257be8220357356cb343efda18ea2cd6df2949d'],
]);

function readAcademyRecord(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

function academyCourseStatus(id) {
  const demo = readAcademyRecord(academyProgressKey(id));
  const digest = academyPackageDigests.get(id);
  const attempt = digest ? readAcademyRecord('launchpad-scorm-12:' + digest + ':0') : null;
  const scormPassed = attempt?.['cmi.core.lesson_status'] === 'passed';
  const completed = demo?.passed === true || scormPassed;
  return {
    completed,
    started: Boolean(demo || attempt),
    resumeScorm: Boolean(attempt && (!demo || !(demo.stage || demo.lab || demo.passed)))
  };
}

function academyCapstonePassed(pathId) {
  return readAcademyRecord('launchpad-capstone-v1:' + pathId)?.passed === true;
}

function academyPathProgress(path) {
  const passed = path.courses.filter(course => academyCourseStatus(course.id).completed).length;
  const capstone = academyCapstonePassed(path.id);
  return {passed, capstone, badge:passed === path.courses.length && capstone};
}
