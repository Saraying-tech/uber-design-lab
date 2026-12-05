# Browser permission regressions

For short-screen, enlarged-text and accessibility checks, see
[`ACCESSIBILITY.md`](./ACCESSIBILITY.md). It separates browser evidence from
the native-device, VoiceOver/TalkBack and OS-keyboard checks still awaiting
device access.

These are persistent Playwright checks of the actual Expo web app at a
400 × 720 viewport, not a mocked copy of the state reducer. All booking,
sharing and notices remain simulated. Each test gets isolated browser storage;
the suite never clears the user's browser data. Requests to other origins, API
routes, or non-read HTTP methods are blocked and fail the test, except for
Metro's same-origin development-only `/symbolicate` error formatter.

## Run

Start the existing **Uber Design Lab** Expo workflow. Then, from the workspace:

```sh
pnpm --filter @workspace/uber-safety test
pnpm --filter @workspace/uber-safety test:browser
```

The browser suite uses `https://$REPLIT_EXPO_DEV_DOMAIN` by default. Outside
Replit, or for a different running preview, supply its URL explicitly:

```sh
BROWSER_TEST_BASE_URL=https://your-preview.example \
  pnpm --filter @workspace/uber-safety test:browser
```

Use a development/test preview, not a live service. The runner deliberately
does not start another Metro process or change native preview configuration.
On systems with a preinstalled Chromium, set `CHROMIUM_EXECUTABLE_PATH` to
its executable instead of downloading a browser. The runner automatically
detects Replit's preinstalled Nix Chromium when present. On other machines
without Chromium, install Playwright's browser once:

```sh
pnpm --filter @workspace/uber-safety exec playwright install chromium
```

Reports, failure screenshots and traces go into the ignored
`generated-artifacts/uber-safety/` directory at the workspace root:

```sh
pnpm --filter @workspace/uber-safety exec playwright show-report \
  ../../generated-artifacts/uber-safety/browser-report
```

No automatic retries hide failures. Assertions wait for UI/storage conditions,
not arbitrary sleeps. The suite also fails on uncaught browser errors.
When returning from Account, it dismisses Expo's known development-only
nested-button warning via its close button if that toast covers the tabs.
This does not fix or suppress the underlying markup warning; accessibility
and markup review remain separate from these permission regressions.

## Covered contracts

- Pre-trip contact preauthorization starts off and requires recipients and
  fields. It is not location-sharing consent. Silence alone never escalates;
  a positive control proves that all eligible conditions can produce a
  **simulated** notice.
- Revoking this-trip preauthorization blocks an eligible notice and remains
  off when reopening the editor. Defaults are a distinct choice; turning them
  off persists after reload.
- Starting sharing requires recipients and fields. Stop sharing remains
  stopped through browser forward/back and reload.
- Both 30- and 60-minute sharing remain active one millisecond before the
  absolute deadline and stop at the deadline when the periodic check runs.
  Returning before expiry preserves sharing; returning from a simulated
  suspended tab after expiry stops it via AppState, with timers paused so
  polling cannot mask a broken foreground listener. Reopening the sharing
  page cannot revive consent. The completed-trip receipt retains the exact
  deadline as the end time, the duration-specific automatic-stop reason, and
  exactly one expiry event (not a manual-stop or trip-end reason).
- Deleting the last trusted contact stops existing sharing, removes default
  recipients from storage, blocks automatic notices and sharing, and stays
  deleted after reload.
- Both safe arrival and cancellation lead through Completed → Privacy Closure.
  Sharing and monitoring end; preauthorization expires. Old authorization
  screens are locked. Dismissing closure or restoring persisted history
  cannot revive a trip or its permissions.

**Storage contract:** only contacts, riders, defaults and completed/cancelled
history persist. Active trips and unsaved consent forms are intentionally
in-memory and disappear on full reload; history is a receipt, not a session to
resume. These tests preserve that distinction rather than adding live-trip
restoration. They do not validate native OS permissions, screen readers,
multiple-tab synchronization, storage failure recovery, or real safety services.

## Focused expiry regression

```sh
pnpm --filter @workspace/uber-safety test:browser sharing-expiry.spec.mjs
```

These four checks use Playwright's browser clock, never a real 30/60-minute
wait or a replacement state reducer. The fixture installs the clock before
initial navigation so AppContext's interval is controlled from its creation.
Fixed wall time plus accelerated timers
checks the exact boundary. For the foreground path, timers are paused and a
browser `visibilitychange` exercises React Native Web's AppState listener.
This is a deterministic browser suspension simulation, not evidence of native
background execution, OS scheduling, small-screen usability or accessibility.

Negative control (temporary, reverted): with AppContext's AppState `change`
callback changed to not call `expire`, the 30- and 60-minute periodic checks
still passed, while both suspended-tab tests failed at the `Only you can see
this trip` assertion. The product file was then restored byte-for-byte.
