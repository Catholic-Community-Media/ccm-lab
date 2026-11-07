# Plan 1 device matrix (2026-11-05)

| Device / browser        | Gate + passcode | Play live | Navigate, keeps playing | Lock screen controls + artwork | Background 5 min | Market switch | Reconnect after network drop | Pop out                                            |
| ----------------------- | --------------- | --------- | ----------------------- | ------------------------------ | ---------------- | ------------- | ---------------------------- | -------------------------------------------------- |
| iPhone Safari (iOS ver) | X               | X         | X                       | X                              | X                | X             | X                            | n/a                                                |
| Android Chrome          |                 |           |                         |                                |                  |               |                              | n/a                                                |
| macOS Safari            | X               | X         | X                       | X                              | X                | X             | X                            | Plays but Market Selector covers Now Playing Text. |
| macOS Chrome            | X               | X         | X                       | X                              | X                | X             | X                            | X                                                  |
| Windows Edge            | X               | X         | X                       | Na                             | Na               | X             | X                            | X                                                  |
| Firefox (desktop)       | X               | X         | X                       | X                              | X                | X             | X                            | X                                                  |
| VoiceOver (iOS)         | X               | X         | X                       | X                              | X                | X             | X                            | X                                                  |
| Keyboard only (desktop) | X               | X         | X                       | X                              | X                | X             | X                            | X                                                  |

## How to test
1. Open https://ccm-lab.netlify.app and enter the lab passcode.
2. Press Play on the player.
3. Navigate Home \<-\> Listen Live; audio should keep playing without a gap.
4. Lock the phone; check lock-screen controls and artwork (the artwork is a placeholder logo).
5. Background the browser/app for 5 minutes; audio should continue.
6. Switch market; the new market's stream should play.
7. Toggle airplane mode for 20 s; expect "Reconnecting..." then playback resumes.
8. Desktop only: use Pop out and confirm audio continues in the pop-out window.

Issues found:
