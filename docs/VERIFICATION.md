# Verification record

Last automated verification: 2026-12-07.

## Verification sources

The maintainer has tested Jelly on a physical iPhone, both in Chrome and as a
home-screen web app, and provided feedback during development.

The records below describe automated tests and development checks. Historical
notes about physical-device checks not being performed refer to those checks,
not to the maintainer's device testing.

## Typing after scrolling back (2026-12-07)

- Swiping or wheeling back leaves tmux in history (copy mode), where typed text
  was read as history commands: on a phone, the first characters of a command
  vanished. Jelly's tmux servers now bind a private key (`user-keys[0]`,
  `User0`) that cancels copy mode and does nothing otherwise. After a mouse
  report, the server sends it before the next input containing typed text.
  Enter, arrows, Esc and Ctrl keys keep their history-mode meaning.
- `e2e/scroll.spec.ts` (local and SSH, vi mode keys) types a command while
  scrolled back and checks that it runs. Without the change the text is lost.

## Phone input through reconnects (2026-12-06)

- Input is no longer disabled while the terminal reconnects, which closed the
  phone keyboard and cleared the text. It keeps focus and text; text typed
  meanwhile is sent when the terminal is back, and Enter, Esc, Ctrl and arrow
  keys are not sent until then.
- Input after more than 4 s without terminal messages sends a ping first and
  holds the keys. Without a pong in 3 s, the socket is replaced and the held
  keys are sent after the new `ready`, unless the reconnect took over 15 s.
- A touch that moves less than 10 px is a tap and opens Input (was 6 px).
- `e2e/resume.spec.ts` (local and SSH) stalls an open socket without a
  visibility change, types, and checks the reconnect, that Input stays enabled
  and focused with its text, that Enter waits, and that the held and later
  text both reach the shell.

## Larger Files viewer and HTML in a tab (2026-11-27)

- Files has a full screen toggle in its header, remembered in local storage,
  and can be resized from its corner on desktop.
- **New tab** opens an HTML file in a browser tab. The tab is opened during the
  click, its `opener` is cleared, and it then loads a fresh single-use page
  link, so the page keeps the CSP sandbox and opaque origin of the preview.
- `e2e/files.spec.ts` (local and SSH) checks that the tab shows the page with
  no opener, and that full screen fills the viewport, is saved and restores.

## File links in the terminal and chat (2026-11-26)

- Paths whose last part has a file extension, optionally with `:line:column`,
  are links when they resolve inside the session's project: relative to the
  project folder, or absolute under it. ⌘/Ctrl-click opens the file in Files,
  which lists its folder first and then shows the file; a missing file shows
  Files' not-found error. Paths outside the project are not links, and Files
  keeps its existing checks.
- The pointer and underline now follow the modifier while the pointer is over a
  link. xterm reads a link's decorations before its `hover` callback, so they
  are read from the modifier state that key and mouse events keep.
- In the chat view, inline code and Markdown link targets that are project file
  paths open Files.
- `e2e/links.spec.ts` (Chromium and WebKit) checks that pressing and releasing
  Ctrl over a link toggles the pointer, and that a relative and an absolute path
  open the project's HTML file in Files. `e2e/chat.spec.ts` checks an inline
  code path in a reply.

## Links in the terminal and chat (2026-11-26)

- The terminal finds http(s) URLs on screen, joining rows that run to the last
  column, as tmux draws wrapped output. ⌘/Ctrl-click opens one in a new tab
  with `noopener`; the pointer and underline appear only while the modifier is
  held, and a plain click still reaches the program. Trailing sentence
  punctuation is dropped, and a closing bracket stays when the URL opened it.
- The chat view also links URLs in prompts, command output and inline code.
- `e2e/links.spec.ts` (Chromium and WebKit) checks that a plain click opens
  nothing, a Ctrl-click opens the trimmed URL, and a click on the second row of
  a 419-character URL opens all of it. `e2e/chat.spec.ts` checks the chat links.

## File uploads to the terminal (2026-11-25)

- The paperclip beside Input, a drop on the terminal or chat, or a pasted image
  uploads files to `${TMPDIR:-/tmp}/jelly-<instanceId>/<random>/` on the
  session's server and pastes their paths, committing Input's text first.
  Nothing is written to the project folder.
- `test/uploads.test.ts` checks authentication, chunk order and sizes, the
  50 MiB limit, file and folder modes, refusal of a folder others can read,
  expiry of week-old uploads, and name sanitizing. `npm run test:ssh` checks a
  two-chunk upload's checksum and modes on the SSH container and the same refusal.
- `e2e/uploads.spec.ts` (local and SSH in Chromium, local in WebKit) attaches
  with the file picker after text in Input, drops two files, pastes an image,
  and runs `cat`/`wc` on the pasted paths; an oversized drop shows the limit.

## Markdown and HTML in the file viewer (2026-11-20)

- Markdown files open formatted with the chat view's renderer (no raw HTML);
  **Source** shows the text.
- HTML files open as a page from a single-use `/api/views/:ticket` link. Its
  response sets a `sandbox allow-scripts` content security policy, so the page
  has an opaque origin, and the iframe carries the same sandbox. The page's
  scripts run, but cannot read Jelly's page or storage, open popups, submit
  forms or navigate the top window. Resources load only over https, data and
  blob, so a page cannot reach plain-http services on the tailnet such as
  Jelly itself. The app's own policy now allows same-origin frames for this.
- `test/files.test.ts` checks authentication, the HTML-only rule, the policy,
  single use, and that view and download links are not interchangeable.
  `e2e/files.spec.ts` (local and SSH, Chromium and WebKit) checks rendered
  Markdown and Source, and an HTML fixture whose script runs and reports that
  it cannot reach the parent page or storage. The toolbar fits at 320 px.

## Input keeps its text when it loses focus (2026-11-08)

- Leaving Input (tapping the chat, hiding the keyboard) used to clear the field
  while the text stayed typed in the terminal. Input now keeps it, and later
  edits continue from it. A composition the blur ends is committed once.
- Keys, IME text or a paste typed directly in the terminal clear Input, so it
  never shows text the terminal no longer holds. Enter, virtual keys and
  switching sessions clear it as before.
- `e2e/input.spec.ts` checks the kept text, a continued edit, a syllable
  committed by blur, and clearing on direct terminal typing.
  `e2e/chat.spec.ts` checks that tapping the conversation keeps the text in
  Input and in the prompt area.

## Shortcut panel closes after Send (2026-11-06)

- **Send** in the floating key panel now closes the panel; Input keeps focus.
- `e2e/keys.spec.ts` checks that the panel closes after Send and that Input
  stays focused. The shared `sendVirtualKey` helper opens the panel when needed
  and expects it to close. The keys, controls, keyboard viewport, workspace,
  quick session and switch viewport tests pass.
- The next CI run failed `e2e/controls.spec.ts` once: the command was typed and
  Enter sent, then a new prompt appeared without the command's output.
  Recording the WebSocket frames showed the resize that follows the font reset
  arriving about 200 ms later, after the command was typed, independent of the
  panel. The screen at the failure held a row from the earlier 33-column grid,
  as tmux shows when the grid grows. The test now waits for the grid to return
  to its original width before typing. The failure did not reproduce locally in
  28 runs, including 10 with tmux 3.6a and 10 with every CPU busy.

## Chat view prompt (2026-11-05)

- On a phone, Input is one row and is cleared when the keyboard closes, while
  the text stays in Claude Code's prompt behind the chat. The chat now shows that
  prompt above the status bar. It is read from the terminal screen in the
  browser: the rows between the last two rules near the bottom that start with
  `❯`. Dim cells, such as the placeholder, are ignored; anything else, such as a
  permission menu, shows nothing.
- With a real Claude Code 2.1 in a scratch tmux socket, the prompt was a rule,
  `❯` and the draft with two-column continuation rows, a rule and a footer, and
  the placeholder was dim.
- `test/fake-claude.mjs` draws the same layout. `e2e/chat.spec.ts` checks that
  the placeholder is not shown, the draft appears while typing and clears on
  Enter, and a draft left after Input is cleared stays visible across wrapped
  rows. The screen was reviewed at 390 × 700.

## Chat view readability (2026-11-05)

- Replies render headings, bullet and numbered lists (one nested level),
  tables, quotes, dividers, code blocks with their language, and http(s) links
  that open in a new tab. Other link targets stay plain text; raw HTML is never
  rendered.
- Consecutive tool calls form one collapsed row that names the tools, the latest
  step and any failures. Edits show removed and added lines, Bash shows its
  description, and file paths show the file name.
- The Working/Idle bar and the Terminal button stay at the bottom; a button
  returns to the latest message after scrolling up.
- `e2e/chat.spec.ts` checks the list, table, link, grouping, failure count,
  command, output and diff rendering. The screens were reviewed with a real
  Claude Code transcript at 390 × 844 and 1440 × 900.

## Esc with tmux 3.6 (2026-11-05)

- GitHub's `ubuntu-latest` moved to Ubuntu 26.04 with tmux 3.6a, and the mobile
  scroll test began failing in about half of the full runs. A trace showed every
  Esc taking about 780 ms to leave tmux copy mode; the last one merged with the
  tap and typing that followed, so the typed command went to copy mode.
- tmux asks for the terminal version (XTVERSION) on attach, and tmux 3.6 delays
  a lone Esc by about half a second when it gets no answer. xterm.js does not
  answer, so the terminal now replies `xterm.js`. With a static tmux 3.6a build
  on this host, Esc took 517–522 ms before and 37–45 ms after, the same as tmux
  3.2a.
- `e2e/terminal-queries.spec.ts` checks the reply and that Esc leaves copy mode
  within 250 ms three times. It fails against tmux 3.6a without the reply.
- WebKitGTK on Ubuntu 26.04 replaces spaces in a download's suggested name
  with `_`, although Jelly sends the exact name. The download test accepts either.
- The output flow test printed a fixed 2 MB and expected at least 128 KB to
  reach the browser before acknowledgements paused it. tmux sends screen updates
  and skips frames for a slow reader: with a client pausing 5–20 ms per read,
  the same flood reached it as 13–38 KB on both tmux 3.2a and 3.6a, so slower CI
  runners failed intermittently. The test now runs `yes` until it interrupts it.

## Chat view for Claude Code (2026-11-04)

- The server finds Claude Code under a local session's shell through Claude's own
  `sessions/<pid>.json` record, checks the process start time against `/proc` so a
  reused PID never matches, and reads the conversation transcript incrementally.
  It never writes Claude's files. Thinking, system reminders, meta entries and
  subagent entries are left out. Tool results update their tool item.
- `test/agent-chat.test.ts` covers process discovery through a wrapper, stale
  records, unusual folder names, rejected conversation IDs, partial last lines,
  incremental revisions, paging and rewritten files.
- `e2e/chat.spec.ts`, in Chromium and WebKit, runs `test/fake-claude.mjs` in a
  real session. It checks rendering (Markdown without HTML, collapsed tools,
  hidden entries), sending through Input to the terminal and the reply,
  Working/Idle status, the view kept after reload, `/clear` switching
  conversations, Reconnect shown above the chat after disconnecting, and no chat button
  for a plain shell.
- Checked against a real 6 MB Claude Code transcript: the first read took 23 ms.

## Copy by dragging in the terminal (2026-11-01)

- Plain drag, double-click and triple-click selections in tmux, local or over
  SSH, reach the browser clipboard through OSC 52. tmux's default
  `set-clipboard external` keeps programs from writing the clipboard with their
  own OSC 52. The browser also accepts OSC 52 only within five seconds of a
  pointer gesture in that terminal, and never answers clipboard queries.
- Chromium writes the clipboard after the copy arrives. WebKit allows writes only
  during the gesture itself, so it shows “Press ⌘C to copy the selection.” and
  ⌘C copies tmux's last selection while xterm has no selection of its own.
  Safari enables ⌘C without a selection because Jelly cancels `beforecopy`.
- `e2e/clipboard.spec.ts` checks drag and double-click copies in Chromium through
  a real paste, the ⌘C fallback in Chromium and WebKit, and that a program's
  OSC 52 does not reach the clipboard. `e2e/ssh.spec.ts` checks a double-click
  copy from the remote tmux.

## Local verification, touch hover and ⌘Enter (2026-10-28)

- `npm run verify` runs the CI checks locally: type checks, backend, soak, SSH,
  Chromium and WebKit tests. The SSH fixture uses Docker when reachable, otherwise
  rootless Podman. Without host WebKit libraries, WebKit tests connect to
  Playwright's official browser container. Download tests use `saveAs()`, which
  works with a remote browser.
- Hover highlights apply only to devices with a hover-capable pointer, so tapped
  buttons on touch screens no longer stay highlighted. Focus, active and open
  states are unchanged.
- ⌘Enter also creates a session, alongside ⌘⇧Enter; it never sends Enter to the
  terminal.
- Inline dialogs moved from `App.tsx` into `WorkspaceDialogs.tsx` without changes
  to their text, actions or focus.
- `npm run verify` passed on this Rocky Linux host with rootless Podman, including
  WebKit through the container.

## Header new-session button (2026-10-28)

- While a session is open, + in the header creates and opens a session in the
  same project without a dialog, like ⌘⇧Enter. Repeated taps during creation
  create one session. The empty state keeps its New session button.
- A mobile Chromium test (390px, touch) checks a single tap, a double tap, the
  resulting names and the 44px target within a 320px viewport. All Chromium
  browser tests passed; the test also runs on WebKit in CI.

## Delete shortcut and dialog focus (2026-10-28)

- ⌘⇧⌫ opens Delete session for the current session with the delete button
  focused; Enter deletes and stops it, Esc cancels. Deleting the open session,
  by shortcut or menu, opens the previous session in its project, or the next
  one when it was first; an emptied project shows its empty state. Without a current session the
  browser's own shortcut is left alone. The chord never reaches the terminal.
- Dialogs now focus their intended field or button when they open. `showModal()`
  had moved focus to the Close button, ignoring React's `autoFocus`.
- A Chromium test presses the chord in a focused local terminal and checks cancel,
  deletion, the unaffected sibling shell and that no input reached the shell. The
  quick-session and rename tests check dialog focus. All Chromium browser tests
  passed; WebKit runs in CI.

## Unregistered sessions and clearer errors (2026-10-28)

- The session list reports tmux sessions on Jelly's private local socket and the
  `jelly-<instanceId>` socket of each SSH host with projects that have no record.
  Only `jelly-<uuid>` names are considered. They can be added to a project on the
  same server, keeping the ID and shell PID, or stopped after confirmation.
- Sessions lost after a reboot are labeled Lost instead of No sessions.
- The web client shows specific server errors for 403 and 409 responses, such as
  the session limit and folder access failures, instead of generic Origin or state
  messages. Only an actual Origin rejection shows the Origin hint.
- Integration tests with real tmux cover listing, adoption with the same PID and
  terminal, wrong-host and duplicate adoption, stopping, and ignoring non-Jelly
  names. Disposable SSH tests cover a remote path with quotes, `$`, `&` and Korean,
  cross-host rejection and remote stop. A Chromium test covers adoption with the
  restored screen, stop confirmation and the Lost label. `npm test`, `npm run check`,
  `npm run test:ssh` and all Chromium browser tests passed. The SSH and browser
  fixtures ran on rootless Podman's Docker-compatible API. WebKit tests were not run
  locally because the host lacks WebKit's system libraries.

## Ordering, deletion and selection scrolling (2026-10-28)

- Projects and sessions can be reordered with a mouse drag or a touch hold then
  drag. Session moves stay within their project. The options menu also provides
  Move up/down. SQLite stores the order separately from existing metadata;
  new items append and session shortcuts follow the saved order.
- Delete session stops and removes a live session in one confirmed action.
  Delete project stops its children and removes their records together, keeping
  server files. A failed stop retains the project and records for retry. The API
  requires `deleteSessions=true` to cascade an existing project.
- Select text forwards swipes and wheel movement through the terminal's existing
  mouse protocol and updates its selectable screen after scrolling. Native text
  selection and explicit copy remain available; unsolicited output leaves the
  snapshot still. No history fetch, PTY resize, or replacement connection is used.
- Store/API tests cover persisted order, append behavior, project boundaries,
  auth/origin checks, partial stop failure and retry. Disposable SSH tests verify
  cascade deletion preserves files and unrelated shells.
- Browser coverage includes native Chromium touch dragging, cancellation, save
  errors, order after reload, one-action deletion, selection scrolling and
  clipboard round trips. All 30 targeted Chromium/WebKit scenarios passed, as
  did `npm test`, `npm run check` and `npm run test:ssh`. WebKit touch gestures
  use modeled events.

## Project and session context menus (2026-10-28)

- Right-click, a 500ms touch hold, or Shift+F10 opens options for the targeted
  sidebar item without changing the active terminal. Project actions include
  files, session creation, renaming and removal. Sessions offer renaming and
  stopping or removal of an ended record. Stop still requires confirmation;
  projects with session records cannot be removed.
- Menus float within the visual viewport, including 320px layouts. Arrow keys,
  Home/End, Escape and Tab support keyboard use. Outside interaction, scrolling
  and viewport changes dismiss the menu. Movement, cancellation and a second
  pointer cancel a pending hold; trailing touch mouse/click events cannot select
  the row or prematurely close the menu.
- Type checks/build and 19 targeted Chromium/WebKit scenarios passed, including
  local/SSH background-item actions, canceling a stop, preserved active shell
  PID/connection, renaming, file previews/downloads, sidebar nesting, session
  shortcuts and the existing workspace workflow. Menu screenshots were inspected.
- Chromium uses native injected touch holds. WebKit models pointer and trailing
  click events; these checks do not claim a new physical iPhone test.

## Terminal scroll distance (2026-10-27)

- Desktop wheel input now preserves pixel, line and page distances when tmux or
  an application captures the mouse. xterm previously reduced a large wheel event
  to one mouse report. Fractional trackpad movement accumulates; direction changes
  and pauses reset the remainder. Native xterm scrollback retains its own handling.
- Slow touch drags retain precise movement. Fast swipes gain distance with speed,
  and momentum has a higher velocity ceiling and a longer decay. Touch, input,
  session changes and viewport changes still stop momentum immediately. Reduced
  motion and held gestures suppress momentum.
- Reports use xterm's negotiated mouse encoding, with at most 40 reports per step
  and no deferred wheel backlog. Desktop input adds no synthetic momentum.
- Type checks and the test build passed. All 22 targeted Chromium/WebKit browser
  scenarios passed across local and SSH terminals: long-output flick distance,
  wheel delta units and direction, fractional trackpad movement, interruption,
  reduced motion, clipboard selection, keyboard geometry and session switching.
  The tests verify unchanged shell PIDs and input after leaving scrollback.

## Project file viewer and downloads (2026-10-19)

- More → Files browses one project directory at a time, including SSH projects.
  Text/code, images and PDFs have read-only previews; unsupported or large files
  remain downloadable. HTML/SVG preview as text. PDF rendering uses the browser.
- Local reads use Linux directory descriptors with no-follow opens. Both backends
  reject parent traversal and symlinks, recheck downloads on redemption, and serve
  only regular files. SSH uses POSIX shell tools and dedicated, non-PTY connections
  with strict host-key verification; no remote installation is required.
- Downloads stream through one-use 30-second grants, without the long-lived key in
  URLs or temporary file copies. Four concurrent operations, 64 pending grants,
  preview byte limits and transfer deadlines bound resources. Disconnect/shutdown
  cancels reads and SSH processes.
- Type checks, all 41 backend/deployment tests and eight SSH integration checks
  passed. Coverage includes traversal/links, special filenames, binary fidelity,
  preview limits, expired/replayed grants, deleted projects, changed files,
  concurrent-transfer limits and cancellation releasing capacity.
- Chromium and WebKit file workflows pass for local and SSH projects at mobile
  sizes, alongside the existing Chromium workspace workflow. Browser checks cover
  native downloads and Unicode names, inert script text, image decoding, unsupported
  formats, 320px layout and unchanged terminal connection/PID. Full Chromium is
  used for PDF checks because Chromium headless shell does not include its PDF
  viewer. A rendered PDF was also visually inspected in full Chromium.
- These are automated mobile viewport checks, not a new physical iPhone test.

## Terminal selection and clipboard (2026-10-15)

- Removed the History button and dialog. Select text freezes only the currently
  visible terminal rows in a native selectable overlay, including a TUI's screen
  or tmux copy-mode position. It does not fetch scrollback, resize the grid, or
  stop output. The bounded scrollback API remains available to API clients.
- Desktop Option-drag on Mac and Shift-drag elsewhere bypass application mouse
  capture. Copy shortcuts use the browser clipboard when text is selected;
  Ctrl+C without selection still reaches the terminal. Ctrl+V now reaches the
  browser paste handler instead of sending a control character.
- The overlay supports native text selection, Select all and Copy over HTTP.
  Clipboard rejection leaves text selectable with an actionable error. Clipboard
  contents are never read programmatically, and nothing is saved to the server.
- Type checks and the production test build passed. Twelve Chromium and eight
  WebKit scenarios passed, covering actual clipboard copy/paste round trips,
  Unicode and HTML-like text, mobile taps, the HTTP fallback, bracketed paste,
  unchanged grid/PID/connection, live output during selection, IME, local/SSH
  scrolling and keyboard geometry.
- Mobile range selection was modeled with DOM Range followed by real taps and
  browser clipboard gestures. Mac selection used a platform override on Linux.
  These checks do not substitute for native iPhone selection-handle or macOS
  keyboard testing of this change.

## Single input row (2026-09-30)

- Removed the pencil button and separate draft mode. Input sends typing directly
  to the terminal; the floating keyboard and keyboard-dismiss button remain.
- Paste text is still available in the floating keyboard. Shift+Enter continues
  to send its modified terminal key sequence. Older draft-mode notes below
  describe the previous interface.
- Browser workflows now use Input for commands, IME, viewport and focus checks.
  README screenshots and videos show the simplified controls.
- Type checks and the build passed; all 25 Chromium and 11 WebKit scenarios passed.

## English interface (2026-09-30)

- Jelly uses one English interface, independent of browser locale. UI labels,
  accessible names, help, errors, page metadata and the home-screen manifest are
  English. New sessions default to `Session N`; existing names are not migrated.
- Backend asset checks verify the English document language, title and manifest.
  Browser workflows use the English UI while retaining Korean composition,
  Unicode paths, terminal output and user-supplied names in their fixtures.
- Setup and API docs were already English. The original goal and historical
  verification record have been translated; Korean examples remain where they
  document the input tests.

## Floating virtual keyboard (2026-09-30)

- Holding the virtual keyboard open reproduced a terminal resize from 35 to 17
  rows on both local and SSH sessions. Earlier key tests opened and closed the
  panel before the fit debounce expired, missing the application redraw.
- Virtual keys now float above the input row, outside normal layout. The panel
  is capped at 320px wide, with 28px keys and smaller spacing. Opening it or
  switching key groups leaves the terminal's position and dimensions unchanged.
- Browser regressions hold each tab open beyond the debounce, assert no resize
  messages or changed output, and repeat while reading history and while the
  native keyboard is open. A cleared-screen prompt must remain visible too.

## Session creation and virtual keyboard (2026-09-30)

- Cmd+Shift+Enter creates a session in the selected local or SSH project. Browser
  coverage checks an empty project, repeated presses, failed creation and retry,
  modal/IME exclusion, and a later project selection during a delayed response.
- The input row opens a virtual keyboard. Keys and Ctrl/Alt/Shift modifiers are
  selected before Send; selection alone produces no terminal input. Switching
  sessions clears the selection. Unsupported chords cannot be sent.
- A raw terminal probe compares virtual keys with physical keys, including
  application cursor mode, function keys, modified arrows and Alt characters.
  Tests also cover retained input focus and the 320px mobile layout.
- Physical and input Shift+Enter preserve the modified key (CSI 13;2u)
  through Jelly's private tmux server. A disposable SSH raw-mode probe verifies
  the same bytes remotely. Ordinary Enter remains CR. The draft input retains
  its native newline behavior; terminal-app interpretation is app-specific.
- These checks use automated browsers and temporary shells, not physical
  iPhone keyboards or paid Codex/Claude sessions.
- WebKit coverage caught touch clicks suppressed by cancelled pointer events.
  Focus preservation now cancels mouse-down instead; touch Send, modifier
  selection and unchanged input focus pass in both browser engines.
- `npm run check`, `npm test` and `npm run test:ssh` passed. Chromium passed
  all 25 scenarios; all 11 WebKit scenarios passed across the initial run and
  the corrected touch-input rerun in an isolated Playwright container.

## Output flow control and deployment lock recovery (2026-09-29)

- Browsers negotiate output acknowledgements and release more data only after
  xterm parsing completes. PTY reads pause above the pending-output threshold;
  invalid acknowledgements or a 30-second stall close the attachment, preserving
  the shell. Old tabs and the CLI retain their existing protocol.
- Real local and disposable SSH browser tests withhold acknowledgements during
  a 2 MiB flood, check that output stops, then release it and verify Unicode output,
  one continuous connection and the original shell PID. Chromium passed all 23
  scenarios, including cached sessions, resume, keyboard geometry and input.
- Linux flock replaces directory-existence locking. Forced-termination tests
  verify immediate recovery without a child, continued exclusion while a build
  child holds the descriptor, and recovery once that child exits. Unknown legacy
  directories and symlinks are refused; the lock inode is never deleted.
- `npm run check` passed. `npm test` passed 26 backend and 8 deployment/retention
  tests; `npm run test:ssh` passed the remote lifecycle suite.
- The opt-in soak runner rotates four isolated sessions through three concurrent
  connections with delayed acknowledgements and repeated disconnects. It checks
  PIDs, empty attachment/client sets, descriptor counts, GC-retained heap and RSS
  after warm-up. CI runs 60 seconds; the duration can be extended to 24 hours.
  This does not replace physical iPhone testing or establish bounds for every
  workload. See SETUP.md for the longer-run command and scope.

## Release storage retention (2026-09-29)

- Successful deployments retain the current and previous healthy releases.
  Failed health checks and redeploying the current release preserve the recovery
  pointer. Release, deployment and cleanup operations share one lock.
- Unreferenced web chunks receive a full 30-day grace period, independent of file
  build timestamps. Reusing a chunk resets its retirement. Active and recovery
  release assets remain protected.
- Cleanup supports a dry run and validates protected pointers and metadata before
  deleting generated artifacts. Tests cover invalid metadata, external symlinks,
  unrecognized directories, untouched database files, rollback and lock contention.
- `npm run check` passed; `npm test` passed 24 backend tests and 5 deployment/retention
  tests. Production cleanup preview selected only an obsolete release and no assets.
- CI exposed an existing assertion that assumed tmux always supplies an exit code.
  Direct fixture metadata confirmed tmux itself sometimes omits it. The lifecycle
  test now compares API and tmux values, checks code 7 when supplied, and still
  requires exited state and retained history. Parsing tests independently enforce
  zero/nonzero codes and omission for unknown status.

## Workspace, SSH isolation and releases (2026-09-28)

- Workspace refreshes cancel superseded requests and reject stale responses.
  Background polling shares one pending refresh. A live terminal survives an
  `unreachable` metadata result; stopped/deleted sessions still dispose it.
- Workspace data, terminal transport and terminal geometry have separate modules.
  Existing input, resume probes, keyboard geometry and session caching remain
  covered by browser tests.
- Remote status polling is bounded and deduplicated per host. A controlled delayed
  remote creation confirmed local creation proceeds independently and same-host
  project deletion stays ordered. Cache invalidation rejects pre-mutation results.
- Development uses loopback port 47822 and `.data/dev`. Tests build under
  `.data/test-build`. Service releases use committed source and isolated locked
  dependencies under `.data/releases`, with atomic activation and health rollback.
  Deployment tests cover rollback, retained old chunks and hash collision refusal;
  API tests cover safe serving of previous chunks.
- `npm run check` passed. `npm test`: 23 backend tests and 1 deployment test passed.
  `npm run test:ssh`: 7 passed. Chromium: 21 passed. WebKit: 6 passed.
- WebKit ran in the pinned Playwright Linux container against a disposable host
  fixture; this machine lacks native WebKit runtime libraries. GitHub Actions
  installs both browser engines and runs all suites from fresh builds.
- CI exposed the empty-server boundary after the last tmux session exits.
  `no current target` is now treated as an absent session for local and SSH
  status/stop operations, with deterministic empty-server regression coverage.
- Browser keyboard movement is simulated. Physical iPhone Chrome and home-screen
  behavior still need device verification.

## Initial public release preparation (2026-09-23)

- `npm test`: 18 passed, including integration coverage with real local tmux.
- `npm run check`: server and web TypeScript checks passed.
- `npm run test:ssh`: 6 passed using a disposable Docker SSH server.
- `npm run test:web`: 8 Chromium scenarios passed for local/SSH and mobile views.
- Credential-pattern scanning found no running-server token in files intended for
  Git. Runtime data, databases, sockets, builds and test output remain excluded.
- Physical iPhone testing was not included.

## Initial backend completion

- Ran on Node.js 24.18.0, tmux 3.2a and Linux.
- `npm test`: 18 passed: one parent integration test, 14 scenarios, two network
  policy tests and one database migration test.
- Server/web type checks passed; Chromium passed five local/SSH desktop/mobile
  scenarios. SSH tests passed five cases using real OpenSSH and tmux.
- Real node-pty and tmux checks covered:
  - Authentication and Origin rejection, invalid paths/sizes and duplicate real paths.
  - Shells in project paths containing spaces, Korean and shell metacharacters.
  - Input sent immediately after WebSocket connection surviving tmux initialization.
  - Unicode output, resizing and background work after detachment.
  - Restored screens and separate scrollback retrieval after reconnecting.
  - Connection handoff and malformed messages closing only the attachment.
  - Single-use, session-scoped browser tickets.
  - The same shell PID after normal shutdown, SIGKILL and API restart.
  - API responsiveness and reconnecting after sending 16 MiB to a stalled reader.
  - Real `top`, detachment, reconnection, resizing and return to the shell.
  - The CLI inside a real PTY, including commands and Ctrl+] detachment.
  - Natural exit (code 7), explicit stop, deletion and missing-session states.
  - Project removal preserving the original directory.
- Test databases and tmux servers were isolated under `.data/test-*` and cleaned up.
- `systemd-analyze --user verify` passed. The user service was installed and enabled;
  account lingering was checked. Restarting the deployed service preserved the
  shell PID and previous output.
- Loopback development HTTP and direct access to the deployment's Tailscale IP
  worked. The Jelly project was registered through the API; verification sessions
  were removed. Tokens, databases, dependencies and builds were ignored by Git.

## Direct Tailscale access

`JELLY_HOST=tailscale` queries the connected Tailscale daemon for this machine's
IPv4 address and binds only there, removing the Serve/HTTPS prerequisite. Network
policy tests reject wildcard, LAN and public bind addresses.

Running `scripts/enable-tailnet.mjs` verified:

- The systemd service listening on port 47821 of its Tailscale address, with no
  wildcard, loopback or LAN listener in that deployment.
- HTTP 200 from `/healthz`, HTTP 401 without credentials and authenticated project access.
- WebSocket command/output round trips with an HTTP Origin.
- Creation, termination and deletion of a verification session, plus CLI discovery
  of the active endpoint.
- An empty `tailscale serve status --json` configuration; Serve was not modified.
- Detailed results saved in the ignored `.data/tailnet-check.json`.

These automated checks originated on the server itself. A user later reported
connection refusal from another tailnet computer, then confirmed access after
allowing Jelly's port in firewalld. Remote HTTP access was user-confirmed; terminal
interaction from that remote device and physical phone usability were not separately
verified. Other services and the default tmux server were untouched.

## Initial web client

React, TypeScript, Vite and xterm.js were added at `/` on the existing server.
Playwright checks used real HTTP/WebSocket and tmux to verify:

- Invalid-key rejection, valid login and authentication after refresh.
- Project registration, session creation and command results in tmux history.
- Disconnect/reconnect and restoring the selected session after page reload.
- A separate mobile context taking control and notifying the previous desktop client.
- Korean text, paste and Enter input.
- No horizontal overflow at 390×844; input and terminal keys remaining visible at 390×520.
- Confirmed session termination and no browser JavaScript errors.
- Public HTML/assets and CSP headers, with unauthenticated API, token-file and source access denied.

Browser servers, databases and tmux were isolated in `.data/browser-test-*` and
cleaned up. Desktop/mobile screenshots were inspected. Tests did not open a real
phone OS keyboard.

After restarting the deployed service, HTML/assets/health returned HTTP 200 and
unauthenticated API requests returned 401. Chromium opened the deployment from the
server, logged in with the real key, listed the existing Jelly project, then logged
out and removed the stored key. No test session was created in existing projects.

## Server folder picker (2026-09-22)

- Authenticated `/api/directories` covered home, parent and root navigation,
  hidden directories, Korean/metacharacter paths and directory symlinks. Regular
  files, file symlinks and broken links were excluded.
- Missing authentication, invalid Origin, relative/NUL paths, absent folders,
  file paths and inaccessible folders were rejected.
- Desktop and 390px mobile checks covered browsing, path entry, filtering, hidden
  folders, empty-folder selection, reopening the previous location and preserving
  form input after navigation failure or cancellation.
- Selecting a folder populated its path and filled the project name only if empty.
  The deployed form was also checked with the home directory's `jelly` folder,
  cancelling before registration.
- Token authentication and value were unchanged. The existing session retained
  its shell PID and status after deployment.

## Agentless SSH projects (2026-09-22)

The disposable Alpine image in `test/ssh-container/Dockerfile` installed only
OpenSSH and tmux. Its SSH port was loopback-only, using temporary keys, aliases and
known_hosts. No Jelly, Node.js, Python or remote agent was installed. Checks covered:

- Multiple Host names, quoted aliases and Include files, excluding wildcard patterns.
- Authentication on the alias API, rejection of SSH flags in targets and refusal of
  unverified host keys.
- Connection checks, duplicate registrations and refusal to remove hosts with projects.
- Remote-only and hidden folders, including Korean, quotes, shell metacharacters and newlines.
- Immediate PTY input, Korean output, resizing and connection handoff.
- Background work after detachment and restored screen/history after reconnecting.
- The same remote shell PID after restarting Jelly.
- `unreachable` for an unresponsive host, without recording termination; recovery
  preserved the shell PID and output.
- Explicit stop/delete preserving project folders and unrelated tmux servers.
- Migration of SQLite project/session relationships to local/remote path uniqueness,
  with a pre-migration backup, foreign-key checks and restart verification.
- Mobile Chromium: alias listing/checking/selection, remote folder selection,
  commands, history, refresh/reconnect, stop and registration cleanup.

Temporary containers, keys and databases were cleaned up. Three concrete SSH aliases
were found in the real server's configuration; no connection or command was made to
those targets. Deployment preserved the existing project and session IDs, shell PID,
status and token. Mobile browser checks on the deployment verified the three aliases,
form population and host options without browser errors.

## Mobile terminal scrolling (2026-09-22)

- A regression test reproduced swipes leaving output unchanged before the fix.
- tmux mouse support and one-finger swipe forwarding use xterm's mouse protocol.
  Attachment updates existing local/SSH sessions, so users need not recreate them.
- Chromium touch emulation checked bidirectional swipes after 120 lines of output,
  commands after returning to the latest screen and history after reload.
- Swiping preserved input focus and outer-page position; tapping focused input.
  Mouse-wheel behavior and Esc leaving history in default/vi modes were checked.
- Local/SSH tests covered upgrading existing `mouse off` sessions on reattachment,
  initial input, unchanged shell PID and reconnection.
- Type checks, 18 backend tests, 5 SSH tests and 4 browser tests passed.

## Single workspace header (2026-09-22)

- Three header bars became one. Mobile height fell from 144px to 56px, adding 88px
  of terminal space. Desktop shows brand, project and session in one bar.
- History remains directly accessible; SSH management, disconnect, stop and full
  server paths moved into More.
- 320px/390px widths, long names and a 390×520 keyboard-sized viewport had no
  horizontal overflow and kept the menu accessible.
- Keyboard opening, Escape dismissal/focus return and outside-click dismissal passed.
- Four browser scenarios and type checks passed, including local/SSH workflows and
  bidirectional touch scrolling. Desktop/mobile screenshots were inspected.
- This historical deployment updated static files without API or tmux restart.

## Font size and compact input (2026-09-22)

- More gained a 10–24px font-size control and 14px reset. Invalid values or unavailable
  browser storage fall back to the default.
- xterm rendering changed 14→18→17→14px, PTY columns changed and reload restored
  18px. Changes preserved the WebSocket connection and shell PID.
- The footer became a 44px row without a duplicate status bar, with optional draft
  input and extra keys. Focus and Korean drafts survived hiding/reopening input.
- At 320×520, expanded input/keys had no horizontal overflow; Send and Esc remained
  accessible. Five browser scenarios and type checks passed; screenshots were inspected.

## Mobile keyboard interaction (2026-09-22)

- A regression reproduced Send losing input focus. Sending, Esc and key expansion
  now retain focus; closing input blurs it before hiding. Opening uses `preventScroll`.
- The workspace follows visual viewport height and offsetTop, coalescing resize/scroll
  events per frame. Pinch zoom retains native zoom/panning; logout removes styles.
- The original sizing implementation waited for a 120ms quiet period and avoided
  duplicate PTY sizes. Later geometry changes above supersede this behavior.
- Chromium covered Send, touch Esc, key expansion, focus dismissal, font settings,
  local/SSH scroll and reconnect behavior.
- Five-step simulated viewport animations checked header/input position, resize
  coalescing and zoom behavior. This was not a real OS keyboard animation test.
- References: [Chrome viewport behavior](https://developer.chrome.com/blog/viewport-resize-behavior),
  [VisualViewport API](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport).

## Shorter UI copy (2026-09-22)

- Login retained key entry, storage and lookup while removing introductory decoration.
  Empty states, status and SSH/folder errors became shorter; redundant hints and
  routine creation/termination notifications were removed.
- Stop consequences, file preservation and actionable errors remained. Help was
  organized by feature.
- Type checks, web build and five browser scenarios passed. Desktop/390px screenshots
  and deployed login/help/logout were checked. The existing session kept its PID
  and status; static files were updated without a service restart.

## Fullscreen and home-screen mode (2026-09-22)

- Fullscreen controls appear only when supported. The whole document enters
  fullscreen so dialogs and notifications remain visible. Browser exits and logout
  update state; viewport and safe-area handling follow the change.
- Home-screen web-app metadata and iPhone instructions were added.
- Type checks, web build and five browser scenarios passed. Chromium exercised the
  real Fullscreen API, dialogs, unchanged PID/WebSocket and logout. Simulated API
  rejection checked the error and retry path.
- Deployed HTTP fullscreen/logout and simulated unsupported-browser UI were checked.
  The existing session remained unchanged without a service restart.
- Physical Android Chrome browser/keyboard transitions and iPhone home-screen launch
  were not tested.
- References: [Fullscreen API](https://fullscreen.spec.whatwg.org/),
  [Chrome fullscreen guide](https://web.dev/articles/fullscreen),
  [WebKit home-screen apps](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).

## Lizard logo and keyboard safe area (2026-09-22)

- The SVG became a four-legged lizard with a curled tail, used on login, desktop
  and the favicon. Mobile shows a 30px logo in the existing list toggle, keeping
  its 44px touch target and 56px header.
- Input focus plus substantial viewport height reduction identifies a keyboard.
  Bottom safe-area padding disappears while open and returns on dismissal. Focus
  alone with a hardware keyboard, or pinch zoom, leaves it intact. Width changes
  reset the baseline; logout cleans up styles.
- Chromium reproduced a stale 34px bottom inset before the fix. Tests then verified
  34→0→34px, restoration while input stayed focused, and existing input/fullscreen/scroll.
- Type checks, web build and five browser scenarios passed. After disabling input
  autocorrection and CSS cleanup, checks/build and one input scenario passed again.
- Deployed SVG, 320/390/1440px layouts and mobile list toggling were inspected.
  The existing session retained PID/status without service restart.
- Physical iPhone keyboards were not inspected. `autocorrect=off` was added, but
  hiding the iOS arrows/Done accessory bar was not implemented.
- References: [WebKit safe-area issue](https://bugs.webkit.org/show_bug.cgi?id=217754),
  [W3C discussion of iOS input accessories](https://lists.w3.org/Archives/Public/public-webapps-github/2026Sep/0121.html).

## Additional mobile terminal keys (2026-09-22)

- The original 44px accessory row contained Esc, Tab, Ctrl+C, paste, Enter and Ctrl+R;
  only the keys scrolled horizontally. Expanded navigation, Ctrl and function keys
  used a two-row grid. The later virtual keyboard replaces this layout.
- Arrows and Home/End respect xterm application cursor mode. Function keys match
  xterm sequences. The original custom Ctrl input accepted one Latin letter.
- A raw-input program in temporary tmux compared virtual/physical key bytes for
  normal/application cursor modes, paging, delete, Shift+Tab, Ctrl and function keys.
- Paste added no Enter. Custom Ctrl input, focus, PID preservation and 320×520 access
  were checked; screenshots of all three key groups were inspected.
- Type checks, web build and six browser scenarios passed, including local/SSH scroll,
  keyboard safe area and fullscreen. These do not replace physical iPhone testing.

## Separate draft sending from submission (2026-09-22)

- Send and Enter in the draft input paste only the draft; the terminal Enter key
  submits it. Help and README were updated.
- A raw-input probe checked Korean drafts and keyboard submission without an appended
  Enter, including a trailing control-character marker to detect delayed input.
  Terminal Enter sent one CR and kept draft focus.
- Type checks and web build passed. Four browser scenarios passed initially; a tap
  in an SSH context without touch support was corrected to click, then SSH/workspace
  scenarios passed again.
- Deployed HTML/JS/CSS matched the new build without a service restart.

## Korean product naming (2026-09-22)

- The Korean product name was standardized as 줼리 in UI, accessibility labels,
  browser/home-screen titles, docs, setup scripts, tests and AGENTS.md.
- The registered `/path/to/jelly` project was renamed in a transaction, preserving
  its ID, path and session records. The API reflected the change.
- Type checks, 18 backend tests and one workspace browser scenario passed. Source
  and builds were checked for old spellings, and deployed assets were verified.
- Mobile browser checks covered titles, logo, key help, registered project and host
  selector. No real user session was attached and the service was not restarted.

## Home-screen lizard icons (2026-09-22)

- The SVG generated opaque, padded PNGs at 180, 192 and 512px. Apple touch metadata
  and a manifest with the product name, standalone display and icons were added.
  `npm run build:icons` regenerates them.
- Only those three icons and the manifest joined the public asset allowlist.
  Integration checks covered unauthenticated GET/HEAD, MIME types, actual PNG sizes,
  cache policy and continued privacy of other files.
- Type checks and 18 backend tests passed. Icons were inspected; the deployment's
  login page metadata and browser decoding of all three PNGs were verified.
- Restart preserved the existing session's PID/status; public assets matched the build.
  Actual iPhone installation was not checked; older installed icons may need re-adding.
- References: [Apple home-screen icons](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html),
  [WebKit home-screen icons](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).

## SSH switching latency (2026-09-22)

- Ticket issuance, WebSocket validation and PTY attachment previously opened separate
  SSH connections. Read operations and attachments now reuse OpenSSH transports,
  with private sockets keyed by host, port, identity and configuration. The original
  idle timeout was 60 seconds.
- Explicit checks use fresh connections for host-key/authentication verification;
  mutations also use separate connections. Pausing a disposable SSH server exposed
  queued stop requests executing after recovery; the fix preserved the existing PID.
- Alternating two sessions six times measured ticket-to-ready medians of about
  427→35ms for warm SSH and 17→13ms locally. This was a loopback Docker fixture,
  excluding physical iPhone/Tailscale latency and first-time SSH authentication.
- Type checks, 18 backend, 6 SSH and 6 browser tests passed. Coverage included shared
  transport, independent input, detach isolation, master loss/recovery, server pause,
  API restart, host-key rejection and local/SSH scrolling.
- Deployment preserved two running session PIDs and statuses.
- Reference: [OpenSSH connection reuse](https://man.openbsd.org/ssh_config#ControlMaster).

## Browser session cache (2026-09-23)

- Instead of rebuilding xterm/WebSocket on every selection, the original cache kept
  the three most recent sessions in a project. Selecting the active session does
  not reconnect. Later work extends the cache across projects.
- Hidden terminals send no input, resize or automatic reconnect. Returning applies
  current dimensions and reconnects if needed; a takeover waits for explicit
  Reconnect. Desktop focus moves to the visible terminal.
- Local/disposable SSH tests blocked new tickets while switching and observed no
  added tickets/WebSockets. Input isolation, hidden sizes, takeover and recovery
  after hidden transport loss passed.
- Visiting a fourth session evicts only the oldest attachment. Reopening preserves
  its shell PID/output. Disconnecting or stopping one session leaves other cached
  connections intact; logout closes all attachments.
- Type checks, web build and eight browser scenarios passed. Desktop focus changes
  were followed by separate SSH and local switching/focus checks. Desktop pointer
  behavior was modeled through matchMedia in a mobile Chromium context.
- Deployed assets were verified without restarting the service or attaching user sessions.
- Slower iPhone home-screen behavior than Chrome was not reproduced directly.
  These checks establish removal of connection/render setup for cached switches;
  first visits, cache misses and page restarts still require a connection.

## Input and Korean composition (2026-09-23)

- A default 44px input row sends typing without a separate Send button. Mobile
  terminal taps focus it; swipes retain scrolling. Dismissing the keyboard leaves
  the row visible. The pencil switches to draft input.
- React does not rewrite the native capture value. During composition, the final
  Korean character is withheld while committed text is sent in order. Keyboard
  updates without composition events hold the final character for 300ms and send
  subsequent edits as deletion/replacement.
- Pending composition commits before Enter, Ctrl, arrows or paste. Paste adds no
  Enter. Focus changes reset tracking so stale input cannot erase new terminal
  content; disconnect, session switch and unmount cancel timers.
- A raw tmux probe inspected received bytes. Chromium's IME API composed
  `ㅎ→하→한`, `한글` and `간→가나`; pending Jamo stayed unsent after a 360ms pause.
  Tests covered Enter/Ctrl+C ordering and duplication, eventless composition/edits,
  ASCII/emoji deletion, input after paste, mobile Enter without keydown and session isolation.
- SSH tests executed a command entered through browser IME. Existing key, scroll,
  font, safe-area, fullscreen and cache coverage passed. Type checks/build passed;
  eight browser scenarios passed initially, then the accessory-row height assertion
  was corrected to exclude its border and input/SSH checks passed again. Nine
  scenarios were verified, with a 320×520 screenshot inspected.
- Actual iPhone IME events and keyboard reopening were not tested. Native Chromium
  composition and simulated events do not substitute for iOS device testing.
- References included local Orca mobile source and
  [Orca input and Korean edits](https://github.com/stablyai/orca/pull/7273).
  Jelly's browser component requires no additional remote installation.

## Returning from the background (2026-09-23)

- The three cached terminals have no time limit. This change reduces the wait until
  input works after app resume, rather than adding screen storage.
- Resume probes apparently open connections with a unique nonce, retaining healthy
  transports and replacing those without a response within 1.2 seconds. Stalled
  connection attempts are cancelled/restarted; ticket, WebSocket and terminal-ready
  setup has an overall 12-second deadline.
- Healthy probes preserve input state/focus, delivering queued input after response.
  Stale events cannot affect replacements. Hidden sessions probe when selected;
  explicit disconnects and device takeovers remain respected.
- SSH idle reuse increased from 60 seconds to 20 minutes, verified with `ssh -G`.
  A policy version in socket names avoids reuse of masters with the old timeout.
  Mutating commands continue to use separate connections.
- Chromium simulated stale OPEN sockets against real local/container SSH terminals.
  Resume-to-ready measured 1,862ms locally and 1,863ms over SSH. Healthy reuse,
  input/focus preservation, deduplicated wake events, stalled tickets, detach/takeover
  semantics, unchanged PIDs and input were checked.
- Type checks, 19 backend tests, 6 SSH tests and 11 browser scenarios passed. API
  probes, invalid nonce rejection and probes never reaching terminal input were checked.
- Deployment restart preserved the running shell's PID/status and matched public
  assets to the build, without attaching or typing into the user's terminal.
- Measurements used simulated local resume/failure events, not a physical iPhone
  suspended for ten minutes or a real-time measurement of the 20-minute idle expiry.

## Limits

- No real-account or paid Codex/Claude Code tasks were run. Shells and a real fullscreen
  TUI (`top`) were tested.
- Slow-consumer and soak tests cover specific scenarios and durations; they do not
  prove a strict memory bound for all workloads.
- Running processes do not survive a reboot of their host.
- Jelly serves one trusted token holder. It is not a sandbox that isolates users.
