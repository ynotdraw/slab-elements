# VoiceOver checks

Scripts that walk each component with VoiceOver in Safari and write down what
VoiceOver says, using only what ships with macOS: `osascript` (JavaScript for
Automation), System Events for the keys, and VoiceOver's own AppleScript
support for what it said. Nothing to install.

They run nightly on a GitHub-hosted Mac, in the
[VoiceOver workflow](../.github/workflows/voiceover.yml), and on pull requests
that change them.

- `index.html` and `main.js` render one component's docs example, the
  `example` in its page's frontmatter in `site/src/content/components/`, after
  a focused Start button: `http://localhost:6010/?c=combobox`. A few native
  elements, like `?c=native-range`, render instead to compare a component
  with: what VoiceOver does to both is Safari's or VoiceOver's, not Slab's.
- `scripts.json` has, for each component, the keys to press, words VoiceOver
  should say (`expect`), and what a person should listen for (`listen`).
- `run.js` runs them and writes `results/<time>.md` and `.json`, and a
  screenshot of each component as its script ended.
- `setup-macos.sh` does the one-time setup below in commands, for CI only.
- `verify.sh` decides the "Verify VoiceOver" check from the Macs' jobs, for CI
  only.
- `check-steps.js` walks the scripts' keys in Chromium, without VoiceOver.
- [`FINDINGS.md`](FINDINGS.md) lists what VoiceOver gets wrong today, the
  steps with a `known` note.

## In CI

Three Macs share the components, each with a summary of what VoiceOver said
for every step and a `voiceover-results` artifact that has the same as
Markdown and JSON, with the screenshots. Run it by hand from the Actions tab, for all the components or
the ones you name.

The job fails when a step doesn't hear every word it `expect`s, unless the
step has a `known` note. VoiceOver's timing varies from run to run, so a
component with a miss runs once more, and only a miss both times counts. The
summary says which components needed the second try. That's a lead, not a finding: VoiceOver's timing and
wording shift between macOS releases. Listen to the step yourself before
filing an issue.

GitHub sometimes has no Mac to give, and cancels a job that has waited 15
minutes for one. The "Verify VoiceOver" check passes with a warning then, and
fails when a job that got a Mac fails. On a pull request it waits only 6
minutes for a Mac to start, since few come after that. One that comes later
still runs. Require that check, not the
"VoiceOver (1/3)" ones, which still show as cancelled and turn the run red. The
build badge in the main README follows the workflow that runs on pushes to
main, so neither changes it. To check what was missed, re-run the failed jobs.

## On your Mac

### One-time setup

All of these can be switched back off after the run. Don't run
`setup-macos.sh` on your own Mac: it grants the shell and `osascript` control
of the computer.

1. **VoiceOver Utility** (Command-F5 to turn VoiceOver on, then
   Control-Option-F8 to open it), General: turn on **Allow VoiceOver to be
   controlled with AppleScript**.
2. **System Settings, Privacy & Security, Accessibility**: allow the app the
   runner is started from (Terminal, or whatever runs `osascript`), so System
   Events can press keys. macOS asks the first time if it isn't allowed.
3. **System Settings, Keyboard**: turn on **Keyboard navigation**.
4. **Safari, Settings, Advanced**: turn on **Press Tab to highlight each item
   on a webpage**. Without it, Tab skips buttons and links.
5. VoiceOver's **Quick Nav** off (press Left and Right arrows together to
   toggle it), so arrow keys reach the page.

### Run it

From the repository's root, in one terminal, serve the page:

```sh
pnpm exec vite --config voiceover/vite.config.js
```

Open http://localhost:6010/?c=combobox in Safari once so Vite builds the
modules, then turn VoiceOver on and, in another terminal:

```sh
osascript -l JavaScript voiceover/run.js combobox
```

Leave the Mac alone while it runs: it types into the front window. Run one
component first and check its "On load" line ends with "Start, button". Then
run the rest, or name several:

```sh
osascript -l JavaScript voiceover/run.js
osascript -l JavaScript voiceover/run.js menu tabs tree
```

## Reading the results

A ✓ means every `expect` word was heard, and a ⚠ that a step with a `known`
note still doesn't hear them. A step's `known` note says what was heard
instead, and when. Take it off once the issue is fixed, so the step fails
again if it comes back.

Even a ✓ doesn't mean the step is right:
"Heard" is the record, and "Listen for" says what a person should check, such
as a missing state or position. A ✗ is a lead, not a finding, until someone
listens to that step by ear. Each real problem becomes an issue with the
accessibility label.

## Adding or changing a script

Every component's page has a script. A new component needs one in
`scripts.json` under its page's file name, with keys that cover what it says
on focus, when it changes, and when it opens or closes. For text that doesn't
take focus, start with `Down`, which does nothing on the Start button but lets
VoiceOver into the example, then move its cursor with `VO+Right`.

With the page served, `node voiceover/check-steps.js tabs` walks a script's
keys in Chromium with the repository's Playwright and prints what has focus
after each step, which catches a wrong key before a VoiceOver run.
