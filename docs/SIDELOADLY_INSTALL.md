# Installing Smile on Your iPhone (Without Expo Go, \$0 Budget)

You can install **Smile** as a standalone native iPhone app using a **free Apple ID** and **Sideloadly** on Windows. This costs **\$0** (no paid \$99/year Apple Developer account needed).

---

## Step 1: Build `Smile.ipa` on GitHub Actions (Free)

Because Windows cannot run Xcode directly, this repo includes a manual GitHub Actions workflow that builds an unsigned `Smile.ipa` on a free macOS cloud runner.

1. Open your private repository on GitHub: `https://github.com/JoannaTee25/smile`
2. Click the **Actions** tab.
3. On the left sidebar, select **Build Unsigned iOS IPA (Sideloadly)**.
4. Click **Run workflow** → **Run workflow**. *(It only runs manually so normal commits never waste your ~190 free macOS minutes/month.)*
5. Wait ~8–15 minutes for the green checkmark.
6. Open the finished run and download the **`Smile-unsigned-ios-ipa`** artifact, then unzip it to get **`Smile.ipa`**.

---

## Step 2: Prepare Your Windows Laptop (One-Time Setup)

1. Install **iTunes** and **iCloud** directly from **apple.com** (do **not** use the Microsoft Store versions — Sideloadly requires Apple's desktop installers).
2. Download and install **Sideloadly** (free) from `https://sideloadly.io/`.

---

## Step 3: Enable Developer Mode on Your iPhone (One-Time Setup)

1. Connect your iPhone to your laptop with a USB cable and tap **Trust This Computer**.
2. On your iPhone, open **Settings → Privacy & Security → Developer Mode**.
3. Turn **Developer Mode** on and restart your iPhone when prompted.
4. After restart, confirm **Turn On** and enter your passcode.

---

## Step 4: Install `Smile.ipa` with Sideloadly

1. Open **Sideloadly** on Windows with your iPhone connected by USB.
2. Drag **`Smile.ipa`** into Sideloadly.
3. Enter your normal **free Apple ID** email.
4. Click **Start** (enter your Apple ID password / 2FA code when prompted by Apple).
5. When Sideloadly shows **Done**, **Smile** will appear on your iPhone Home Screen!
6. On your iPhone, open **Settings → General → VPN & Device Management**, tap your Apple ID email, and tap **Trust**.

> **Local Wi-Fi permission:** The first time you open Smile and pair/sync with your laptop, iOS will ask to allow **Local Network** access. Tap **Allow**.

---

## Step 5: Weekly 7-Day Refresh (Keep All Your Songs!)

With a free Apple ID, Apple limits sideloaded apps to:
- **7 days** per signing certificate
- **3 sideloaded apps** at the same time

**You do NOT lose your downloaded MP3s, likes, or playlists when refreshing.** Smile stores relative filenames inside the app container, so your offline music stays safe across re-signs.

To refresh:
- Turn on **Auto-Refresh** in Sideloadly (refreshes automatically over Wi-Fi whenever both your laptop and iPhone are on the same network), **or**
- Reconnect your iPhone once a week and click **Start** in Sideloadly again (takes ~10 seconds).
