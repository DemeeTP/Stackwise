// Loaded into every suite by run_all.mjs: test browsers ask for reduced motion, so the site's fades
// (29_calm) are skipped and a click's result is there right away. The suites check behaviour, not animation.
// A suite that wants to test the motion itself can pass {reducedMotion: 'no-preference'} to newContext/newPage.
const pw = require(require.resolve('playwright', {paths: [__dirname, process.cwd()]}));
const launch = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (opts) => {
  const b = await launch(opts);
  const nc = b.newContext.bind(b), np = b.newPage.bind(b);
  b.newContext = (o) => nc({reducedMotion: 'reduce', ...(o || {})});
  b.newPage = (o) => np({reducedMotion: 'reduce', ...(o || {})});
  return b;
};
