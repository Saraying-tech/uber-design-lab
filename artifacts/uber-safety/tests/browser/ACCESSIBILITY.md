# English accessibility and small-screen verification

## Status

Browser checks are verified; **native-device acceptance is not complete**.
The user approved handing off the completed UI/browser changes separately
from native acceptance. This delivery does not sign off native devices:
the device checklist below remains outstanding follow-up work.
No connected physical iPhone/Android device, VoiceOver or TalkBack session is
available in this workspace. Do not treat Chromium results as those results.
No real transport, messaging, location or emergency APIs were connected.
Uber-neutral colors and the existing English simulation notices are preserved.

## Reproducible browser checks

Start the existing Uber Design Lab Expo workflow, then run:

```sh
pnpm --filter @workspace/uber-safety typecheck
pnpm --filter @workspace/uber-safety test
pnpm --filter @workspace/uber-safety exec playwright test accessibility.spec.mjs
```

The accessibility suite uses isolated storage, blocks external services/API
writes, and tests actual rendered RN Web controls rather than mocking them.
See `README.md` for browser installation and output locations.

| Check | Browser evidence | Limits |
| --- | --- | --- |
| Short screen | 320 × 568 contact, safety preferences and check-in flows | Not physical display/safe-area validation |
| Larger text | 200% text-only DOM enlargement, action wrapping and reachable Save/confirmation buttons | Not iOS Dynamic Type, Android font/display scale or browser zoom |
| Input labels | Explicit Name/Phone labels, focus returned to invalid field, live error message | Speech output not heard |
| Keyboard navigation | Name → Phone → relationship Tab order, Enter/Space activation, visible neutral focus outline | Not Switch Control or native hardware keyboard |
| States | Switch checked state, recipient checkbox state and pressed selection state in rendered DOM | Not native screen-reader state speech |
| Touch areas | Exercised controls have at least 44 × 44 CSS pixels and remain within viewport width | Native hit testing pending |
| Sharing form scroll | Touch-drag regression selects two contacts and a purpose, scrolls to data and duration, and confirms or cancels using fixed bottom actions at 375 × 667 and 320 × 568 | Browser touch emulation, not Android/iOS native proof |
| Chat | 320 × 420 reduced viewport, input/send and horizontally scrollable quick replies; chronological authored message labels | Reduced viewport is not an OS keyboard |
| Privacy | Existing seven permission regressions passed after shared-control changes; eight policy checks passed | No real safety-service validation |

The browser text-enlargement helper only enlarges textual nodes and input text;
it does not modify app font settings. Messages are chronological on web and
when a native screen reader is enabled; normal native touch chat remains
inverted. Screen-reader users can read each message's sender and content.

Run the focused sharing-scroll checks with:

```sh
pnpm --filter @workspace/uber-safety exec playwright test sharing-scroll.spec.mjs
```

The sharing form now gives its options a bounded scroll area and keeps both
consent/cancel actions outside that area, above the bottom safe-area inset.
The regression uses touch drags rather than auto-scrolling elements into view,
and verifies that selecting no data still disables consent. The reported
Android native scrolling symptom still needs native retesting; the browser
results do not establish its device-specific cause.

## Native acceptance checklist — pending device access

Record device model, OS version, Expo Go version, text/display settings,
screen reader, outcome and any screenshot/video evidence for each row.
Use demo names/numbers only. Never invoke a real call or messaging service.

Run on a short-screen iPhone and Android phone, in portrait and landscape,
with default and largest available accessibility text/display sizes:

1. Open Account → Add trusted contact. Read the title and simulation notice.
   Swipe through Name, Phone, relationship choices and Save. Ensure labels
   and selected states are spoken, decorative icons are skipped and reading
   order matches the visible content.
2. Submit blank values. Verify the error is announced and the invalid field
   receives focus. Enter a name and demo phone number with the native soft
   keyboard open; scroll to relationship and Save without hiding controls
   underneath the keyboard or home indicator. Save once; verify one contact.
3. Book a simulated trip. At Safety Preferences, inspect switches, recipient
   checkboxes, fields, wait options and the full confirmation button. Toggle
   each using VoiceOver/TalkBack. Enable confirmation for Keep Monitoring.
4. Trigger Route Deviation. Read the entire check-in. Reach I'm OK, Keep
   Monitoring and Need Help at maximum text size; enter and cancel each
   confirmation. Confirm help stays simulated and cancellation has no effect.
   Check focus after conditional controls appear/disappear and after Back.
5. Open driver chat with the native keyboard visible. Send entered text and
   each quick reply; verify input/send remain visible and tappable on a short
   screen. With the reader enabled before opening and then toggled at runtime,
   confirm messages read oldest-to-newest with their sender and without
   trapping focus. Check that opening/dismissing the keyboard does not hide
   the newest message or the composer.
6. On Share trip status, read recipient/field/purpose/duration selections;
   confirm every state is spoken. Start simulated sharing, inspect the receipt,
   then Stop sharing. These changes must not enable a real service.
7. Navigate with a hardware keyboard or Switch Control where available:
   verify visible focus, logical traversal, no trapped controls, and usable
   Back/Save/Cancel/Send actions. Verify repeated taps do not hit a neighbor.

Any failure needs a minimal reproduction and a focused repair/retest on that
same device. Native acceptance must remain open until evidence exists; the
automated browser suite cannot sign it off.
