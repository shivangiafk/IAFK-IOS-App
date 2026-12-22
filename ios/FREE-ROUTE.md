# Install on your iPhone for free (no Mac)

A cloud Mac builds the app; a Windows tool puts it on your iPhone. The app lasts 7 days, then you reinstall (repeat step 5).

1. **GitHub account** – sign up free at github.com. Create a new empty **private** repository named `invest-aaj-for-kal`.
2. **Upload the project** – tell Claude the repository address. Claude runs git from this folder; the first push opens a browser window where you sign in to GitHub. Private files (`signing/`, APKs, builds) are excluded by `.gitignore`.
3. **Build** – on GitHub open the repository → **Actions** → **iPhone build** → **Run workflow**. Wait about 5–10 minutes until it shows a green tick.
4. **Download** – open the finished run → **Artifacts** → `InvestAajForKal-ipa` (a zip). Unzip it to get `InvestAajForKal.ipa`.
5. **Install** – on Windows install iTunes and iCloud from apple.com (not the Microsoft Store versions) and Sideloadly from sideloadly.io. Connect the iPhone by cable, tap **Trust**, open Sideloadly, drag in the `.ipa`, enter your Apple ID, press **Start**.
6. **Allow it** – iPhone: Settings → Privacy & Security → turn on **Developer Mode** (restarts the phone), then Settings → General → VPN & Device Management → your Apple ID → **Trust**.
7. Open **Invest Aaj For Kal** from the home screen.

Notes: use an Apple ID you are comfortable with; Sideloadly is a third-party tool, so download it only from its own site. The first build was written without a Mac to test on, so the workflow may stop on a small error; send the red error text to Claude to fix.
