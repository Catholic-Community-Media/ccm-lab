# CCM app (Lightcast)

The CCM app is built and published by Lightcast. It carries Wake Up! live and all VOD (video and audio). Podbean holds the Wake Up! archive.

Source: the app configuration embedded in https://catholiccommunity-media.lightcast.com/ (Lightcast web app), read on 2026-11-06. **Confirmed by Christopher on 2026-11-06** (App Store, Google Play, Roku, Fire TV links below are the ones he supplied).

| Platform | Store link |
|---|---|
| iPhone / iPad / Apple TV | https://apps.apple.com/us/app/catholic-community-radio/id1218829801 (one App Store app, id1218829801, covers all three) |
| Android | https://play.google.com/store/apps/details?id=com.lightcast.catholiccommunitymedia |
| Roku | https://channelstore.roku.com/en-ca/details/2bc34dde3ec5da38831fe19b6042fee9:74a87143c299b37684a5f97ba428cdf9/catholic-community-media |
| Fire TV | https://www.amazon.com/gp/product/B0CR32YBM1 |
| Web | https://catholiccommunity-media.lightcast.com/ |

Lightcast's platform list also names Android TV, but there is no published Android TV entry.

## Use on the site

- The "Get the CCM app" home card shows App Store and Google Play badges plus "Also on your TV: Roku · Apple TV · Fire TV".
- Store URLs belong in the `siteSettings` global (fields such as `appIosUrl`, `appAndroidUrl`, `appRokuUrl`, `appFireTvUrl`; Apple TV uses `appIosUrl`) so staff can change them without a deploy.
- Use the official Apple and Google badge artwork and follow their guidelines. Don't redraw the badges.
