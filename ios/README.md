# Invest Aaj For Kal – iPhone version

The same offline app as the Android build. `ios/project.yml` points at `../app/src/main/assets`, so every screen, animation, icon and sample value is shared. Only the thin iPhone shell in `InvestAajForKal/` is new:

| File | What it does |
|---|---|
| `MainViewController.swift` | Opens `assets/index.html` in a WKWebView; answers the page's native calls (Face ID / Touch ID / passcode, theme, notifications, saved settings, haptics, keyboard fit); left-edge swipe = Back; links open Safari / WhatsApp; re-locks after 30 s in the background |
| `Reminders.swift`, `Quotes.swift` | Order alerts and the 9:00 / 19:00 motivational notes |
| `AppDelegate.swift` | Starts the app |
| `Assets.xcassets` | App icon and black launch colour |

## Build on a Mac

1. Install Xcode (App Store) and XcodeGen: `brew install xcodegen`
2. `cd ios && xcodegen` (creates `InvestAajForKal.xcodeproj`)
3. Open the project in Xcode, pick your iPhone or a simulator, press Run.
   - First time on a real iPhone: Xcode → target **InvestAajForKal** → *Signing & Capabilities* → choose your Apple ID team. Free accounts install for 7 days; a paid Apple Developer account ($99/yr) is needed for TestFlight and the App Store.
   - Change the bundle id `com.investaajforkal.demo` if Xcode says it is taken.

## No Mac

Push this folder to a GitHub repository and run **Actions → iPhone build**. It builds on a cloud Mac and gives a simulator build to download. An installable iPhone file (IPA) still needs your Apple developer signing, which can be added to that workflow once you have the account.

## Not yet tested

Nothing here has been compiled or run on an iPhone (this was written on Windows). Expect small fixes on the first build, and check on a real device: Face ID prompt, keyboard on Search, notifications, edge-swipe Back, sound, and the safe areas around the notch.
