// Runs the VoiceOver scripts in scripts.json against Safari and writes down
// what VoiceOver says. Only what ships with macOS: JavaScript for Automation
// (osascript), System Events for the keys, and VoiceOver's own AppleScript
// support for what it said.
//
//   osascript -l JavaScript voiceover/run.js [--shard=1/3] [component ...]
//
// With no components, it runs them all. With a shard, it runs that share of
// them, so CI can split them between Macs. The page server must be running
// (see README.md) and VoiceOver must be on. Results go to voiceover/results/:
// what was heard as Markdown and JSON, and a screenshot of each component as
// its script ended.

ObjC.import('Foundation');

const PAGE = 'http://localhost:6010/?c=';

// How long to listen after each key, and how often to check what VoiceOver
// last said while listening. VoiceOver keeps only its last phrase, so checking
// often is how a step that says two things gets both. At 1.5 seconds and
// every 100 milliseconds, runs on GitHub's Macs missed a different few steps
// each time.
const LISTEN_MS = 2500;
const POLL_MS = 50;
const LOAD_MS = 4000;

const KEY_CODES = {
  Backspace: 51,
  Delete: 117,
  Down: 125,
  End: 119,
  Enter: 36,
  Escape: 53,
  F10: 109,
  F6: 97,
  Home: 115,
  Left: 123,
  PageDown: 121,
  PageUp: 116,
  Right: 124,
  Space: 49,
  Tab: 48,
  Up: 126,
};

const MODIFIERS = {
  Alt: ['option down'],
  Cmd: ['command down'],
  Ctrl: ['control down'],
  Shift: ['shift down'],
  VO: ['control down', 'option down'],
};

const app = Application.currentApplication();
app.includeStandardAdditions = true;

const events = Application('System Events');
const voiceOver = Application('VoiceOver');

const here = () => {
  const path = $.NSProcessInfo.processInfo.arguments.js
    .map((argument) => argument.js)
    .find((argument) => argument.endsWith('run.js'));

  // Run from the repository's root, if the path didn't come through.
  return path
    ? $(path).stringByStandardizingPath.stringByDeletingLastPathComponent.js
    : `${$.NSFileManager.defaultManager.currentDirectoryPath.js}/voiceover`;
};

const readFile = (path) =>
  $.NSString.stringWithContentsOfFileEncodingError(
    path,
    $.NSUTF8StringEncoding,
    null,
  ).js;

const writeFile = (path, text) =>
  $(text).writeToFileAtomicallyEncodingError(
    path,
    true,
    $.NSUTF8StringEncoding,
    null,
  );

// VoiceOver has said nothing yet when it has no last phrase to give.
const lastPhrase = () => {
  let phrase;

  try {
    phrase = voiceOver.lastPhrase.content();
  } catch {
    phrase = undefined;
  }

  return phrase ?? '';
};

// Listens for `ms`, and returns each new thing VoiceOver said, in order.
const listen = (ms, before) => {
  const heard = [];
  let previous = before;

  for (let waited = 0; waited < ms; waited += POLL_MS) {
    delay(POLL_MS / 1000);
    const phrase = lastPhrase();

    if (phrase && phrase !== previous) {
      heard.push(phrase);
      previous = phrase;
    }
  }

  return heard;
};

const press = (key) => {
  if (key.startsWith('Type:')) {
    events.keystroke(key.slice('Type:'.length));
    return;
  }

  const parts = key.split('+');
  const name = parts.pop();
  const using = parts.flatMap((modifier) => MODIFIERS[modifier] ?? []);
  const code = KEY_CODES[name];

  if (code === undefined) {
    throw new Error(`Unknown key "${key}".`);
  }

  events.keyCode(code, using.length > 0 ? { using } : {});
};

// Progress, in the terminal or the job's log, so a run that stops partway
// shows where. JavaScript for Automation writes it to standard error.
const log = (message) => console.log(`${new Date().toISOString()} ${message}`);

const runStep = (step) => {
  const heard = [];

  for (const key of step.keys) {
    if (key.startsWith('Wait:')) {
      heard.push(
        ...listen(
          Number(key.slice('Wait:'.length)),
          heard.at(-1) ?? lastPhrase(),
        ),
      );

      continue;
    }

    const before = lastPhrase();
    press(key);
    heard.push(...listen(LISTEN_MS, before));
  }

  log(`  ${step.keys.join(' ')}: ${heard.join(' · ') || '(nothing)'}`);

  const said = heard.join(' | ').toLowerCase();

  const missing = (step.expect ?? []).filter(
    (text) => !said.includes(text.toLowerCase()),
  );

  const pass = missing.length === 0;
  const status = pass ? '✓' : step.known ? '⚠' : '✗';

  return { ...step, heard, missing, pass, status };
};

// What the screen showed, to tell a wrong key from a wrong announcement
// without a Mac to hand. Skipped when screen recording isn't allowed.
const screenshot = (path) => {
  try {
    app.doShellScript(`/usr/sbin/screencapture -x '${path}'`);
  } catch {
    // Not allowed, or no display.
  }
};

// Through `open`, rather than by scripting Safari, which needs no permission
// to control Safari and works the first time Safari opens. Each page opens in
// a new tab, in front, with its Start button focused. The last page's tab is
// closed first, because VoiceOver can stay in a tab that's no longer in front.
const load = (component) => {
  log(`${component}: loading`);
  app.doShellScript('/usr/bin/open -a Safari');
  delay(1);
  events.keystroke('w', { using: ['command down'] });
  delay(1);
  app.doShellScript(`/usr/bin/open -a Safari '${PAGE}${component}'`);
  delay(LOAD_MS / 1000);

  // Whatever VoiceOver says as the page loads, ending, if all went well,
  // with "Start, button".
  return listen(LISTEN_MS, '');
};

const markdown = (results) =>
  [
    `# VoiceOver run, ${new Date().toISOString()}`,
    '',
    ...results.flatMap(({ firstTry, loaded, steps, title }) => [
      `## ${title}`,
      '',
      ...(firstTry
        ? [
            `Ran twice. The first try missed: ${firstTry
              .filter(({ status }) => status === '✗')
              .map(({ keys }) => keys.join(' '))
              .join(', ')}.`,
            '',
          ]
        : []),
      `On load: ${loaded.join(' | ') || '(nothing)'}`,
      '',
      '| | Keys | Heard | Missing | Listen for | Known issue |',
      '| --- | --- | --- | --- | --- | --- |',
      ...steps.map(
        ({ heard, keys, known = '', listen: hint = '', missing, status }) =>
          `| ${status} | ${keys.join(' ')} | ${heard.join(' · ').replaceAll('|', '/') || '(nothing)'} | ${missing.join(', ')} | ${hint} | ${known} |`,
      ),
      '',
    ]),
  ].join('\n');

function run(argv) {
  // By its process: `running()` was seen to say no while VoiceOver was on.
  const on = app.doShellScript(
    "/usr/bin/pgrep -f 'VoiceOver.app/Contents/MacOS/VoiceOver' || true",
  );

  if (!on) {
    throw new Error(
      'VoiceOver is off. Turn it on with Command-F5, then run this again.',
    );
  }

  const directory = here();
  const scripts = JSON.parse(readFile(`${directory}/scripts.json`));
  const named = argv.filter((argument) => !argument.startsWith('--shard='));

  const [shard, shards] = (
    argv.find((argument) => argument.startsWith('--shard=')) ?? '--shard=1/1'
  )
    .slice('--shard='.length)
    .split('/')
    .map(Number);

  // Every third one, rather than the first third, so long scripts next to
  // each other don't all land on one Mac.
  const components = (named.length > 0 ? named : Object.keys(scripts)).filter(
    (_, index) => index % shards === shard - 1,
  );

  const unknown = components.filter((component) => !scripts[component]);

  if (unknown.length > 0) {
    throw new Error(`No script for ${unknown.join(', ')}.`);
  }

  const stamp = new Date()
    .toISOString()
    .replaceAll(':', '-')
    .replace(/\..+/, '');

  $.NSFileManager.defaultManager.createDirectoryAtPathWithIntermediateDirectoriesAttributesError(
    `${directory}/results`,
    true,
    $(),
    null,
  );

  const attempt = (component) => {
    const loaded = load(component);
    log(`  On load: ${loaded.join(' · ') || '(nothing)'}`);
    const steps = scripts[component].steps.map((step) => runStep(step));

    return { loaded, steps };
  };

  const results = [];

  // Written after each component, so a run that stops partway keeps what it
  // heard.
  for (const component of components) {
    let result = attempt(component);

    // VoiceOver's timing varies from run to run, and a step can miss a
    // phrase that a second run hears. A component with a new miss runs once
    // more, and only a miss both times counts. The summary says which
    // passed on the second try.
    if (result.steps.some(({ status }) => status === '✗')) {
      log(`${component}: a step missed, so it runs once more`);
      result = { ...attempt(component), firstTry: result.steps };
    }

    screenshot(`${directory}/results/${stamp}-${component}.png`);
    results.push({ component, ...result, title: scripts[component].title });

    writeFile(
      `${directory}/results/${stamp}.json`,
      JSON.stringify(results, null, 2),
    );

    writeFile(`${directory}/results/${stamp}.md`, markdown(results));
  }

  const passed = results
    .flatMap(({ steps }) => steps)
    .filter(({ pass }) => pass).length;

  const total = results.flatMap(({ steps }) => steps).length;

  return `${passed} of ${total} steps heard what they expected. Results in voiceover/results/${stamp}.md`;
}
