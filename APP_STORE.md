# Publishing Slime Merge to the App Store

The iOS app is already in this repo (`ios/`), and GitHub builds, signs and uploads it for you, so you don't need a Mac. The steps below are the parts only you can do in your Apple account. Each one takes a few minutes.

**Already ready:** the app builds for iPhone on every push (Actions → iOS, green), the store text to paste is in [store/LISTING.md](store/LISTING.md), and five screenshots at Apple's 6.9" size are in `store/screenshots-6.9/`. In the app, the website-only things are hidden: no goo packs for money, no sign-in, no "Add to Home Screen" and no link to the other games.

**Once Apple approves your developer account**, do steps 2 to 9 in order. Expect about an hour of clicking, then 1–3 days of review.

## 1. Join the Apple Developer Program

- Go to [developer.apple.com/programs/enroll](https://developer.apple.com/programs/enroll/) and enroll as an **Individual** ($99/year).
- Approval takes from a few hours to a couple of days. Wait for the confirmation email before step 2.

## 2. Find your Team ID

[developer.apple.com/account](https://developer.apple.com/account) → **Membership details** → **Team ID**. It's a 10-character code like `A1B2C3D4E5`.

## 3. Register the app's Bundle ID

[Certificates, IDs & Profiles → Identifiers](https://developer.apple.com/account/resources/identifiers/list) → **+** → **App IDs** → **App**:

- Description: `Slime Merge`
- Bundle ID: **Explicit** → `com.ringh0st.slimemerge`
- Leave every capability unchecked → Continue → Register.

## 4. Create the app in App Store Connect

[appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **Apps** → **+** → **New App**:

- Platform: **iOS**
- Name: `Wobblo: Slime Merge` ("Slime Merge" alone is taken).
- Primary language: English
- Bundle ID: `com.ringh0st.slimemerge`
- SKU: `slimemerge`
- User access: Full Access

## 5. Create an App Store Connect API key

This key lets GitHub sign and upload builds for you.

App Store Connect → **Users and Access** → **Integrations** → **App Store Connect API** → **Team Keys** → **+**:

- Name: `GitHub`
- Access: **Admin**. Admin is required so GitHub can create the signing certificate automatically.
- Click **Download API Key**. You get a file named `AuthKey_XXXXXXXXXX.p8`. **You can only download it once**, so keep it safe.
- Note the **Key ID** shown next to the key and the **Issuer ID** shown above the list.

## 6. Add 4 secrets to GitHub

[Repo → Settings → Secrets and variables → Actions](https://github.com/ringh0st/slime-merge/settings/secrets/actions) → **New repository secret**, four times:

| Name | Value |
| --- | --- |
| `APPLE_TEAM_ID` | Team ID from step 2 |
| `ASC_KEY_ID` | Key ID from step 5 |
| `ASC_ISSUER_ID` | Issuer ID from step 5 |
| `ASC_KEY_P8` | The **entire contents** of the `.p8` file, including the `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` lines. Open it in a text editor and copy everything. |

Never paste these into a chat, an issue or a commit. GitHub secrets are encrypted and hidden from logs.

## 7. Build and upload

[Actions → iOS](https://github.com/ringh0st/slime-merge/actions/workflows/ios.yml) → **Run workflow** → **Run workflow**.

It takes about 10 minutes. Apple then processes the build for another 5–30 minutes before it shows up under **TestFlight** in App Store Connect.

## 8. Try it on your iPhone with TestFlight

- App Store Connect → your app → **TestFlight** → **Internal Testing** → **+** → create a group and add yourself.
- Install the **TestFlight** app from the App Store on your iPhone, then accept the invite.
- You can also invite up to 10,000 friends with a public link under **External Testing**. Their first build goes through a quick beta review.

## 9. Submit to the App Store

In App Store Connect → your app → the **iOS App 1.0** page, fill in:

- **Screenshots**: drag in the five from `store/screenshots-6.9/` (6.9" iPhone, 1320 × 2868), in their numbered order.
- **Promotional text**, **Description**, **Keywords**, **Support URL** and **Privacy Policy URL**: copy them from [store/LISTING.md](store/LISTING.md).
- **App Review Information**: untick "Sign-in required", and paste the review notes from LISTING.md (they explain the boards, reporting names and how to try the Arena).
- **App Privacy** (left sidebar) → Get Started → **"Yes, we collect data from this app"**, then tick these, each **not linked to the user's identity** and **not used for tracking**:
  - **User Content → Gameplay Content** (the nickname and scores on the public boards), for **App Functionality**.
  - **Identifiers → User ID** (the random key that makes a nickname yours), for **App Functionality**.
  - **Usage Data → Product Interaction** (the anonymous daily counts: opens, games, jars, shop, Arena, first steps, coming back), for **Analytics**.
  - **Diagnostics → Crash Data** (anonymous counts of errors by app version), for **Analytics**.
  - **Contact Info → Email Address** and **Contact Info → Name** (optional sign-in with Apple or Google, 13 and over), for **App Functionality**, **linked** to the user, not used for tracking.
  The app sells nothing, so nothing else applies. Accounts can be deleted in the app (Me → Delete my account), as Apple requires. (The website's goo purchases aren't in the app.)
- **Age rating** questionnaire: no violence, no mature themes, no gambling, no ads, no chat. Players' **nicknames** are shown publicly: answer **yes** to user-generated content where it asks. They are filtered, can be reported in the game, and you can hide a name, ask its player to change it, or change it on the admin page (`?stats` → Names). Take the rating Apple gives (4+ or 9+).
- **Category**: Games → Puzzle, secondary Games → Casual. Not the **Kids** category: it needs a parental gate before every link out of the app and has stricter rules for public nicknames.
- **Price**: Free (Pricing and Availability in the sidebar). Pick the countries, or leave all.
- **Build**: pick the build you uploaded in step 7.

Then click **Add for Review** → **Submit**. Review usually takes 1–3 days.

## Shipping updates

Push changes to `main`, then run the iOS workflow again. Each run gets a new build number automatically. For a new App Store version, also bump `MARKETING_VERSION` in `ios/App/App.xcodeproj/project.pbxproj` (e.g. `1.0` → `1.1`).

## Android

Every push builds a test APK: [Actions → Android](https://github.com/ringh0st/slime-merge/actions/workflows/android.yml) → latest run → **Artifacts** → `slime-merge-apk`. Unzip it, copy it to an Android phone and open it to install. You may need to allow "Install unknown apps". Publishing on Google Play ($25 one-time) needs a signed release build, which can be added later.
