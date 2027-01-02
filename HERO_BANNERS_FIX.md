# Hero Banners Permission Error Fix Guide

## 1. Why the Error Happened (In Simple Words)

When you clicked **Publish** (or loaded **Hero Banners**) in the Admin Panel, Firebase returned:

> `Missing or insufficient permissions on "heroBanners".`

This happened for two simple reasons:

1. **The live Firebase project still had older Firestore Security Rules.**  
   Your live database (`prime-housing-72330`, database `(default)`) did not yet have the updated rules for the `heroBanners` collection and helper functions like `isEditorOrAbove()` and `isValidOptionalString()`. When an un-updated Firestore database receives a request for `heroBanners`, it blocks it with a permission error.
2. **Your signed-in user must have an active `admin` or `editor` record in the same database.**  
   Firestore checks `admins/{your-uid}` (or custom claims on your Auth token) inside project **`prime-housing-72330`** and database **`(default)`**. If that document is missing, inactive (`active: false`), or in a different database/project, Firestore rejects banner writes.

*(Note: `heroBanners.rules.txt` is only a stripped-down reference file so you can easily read the `heroBanners` and `admins/{uid}` rules. Always publish the complete `firestore.rules` file, because publishing only a partial snippet removes rules for your other collections or fails with missing helper errors.)*

---

## 2. What Was Changed

- **`src/firebase.js`**: Confirmed the app connects to project **`prime-housing-72330`** and Firestore database **`(default)`**, and exported `FIREBASE_PROJECT_ID` and `FIRESTORE_DATABASE_ID`.
- **`firestore.rules`** *(complete rules file with all collections preserved)*:
  - **`heroBanners/{bannerId}`**:
    - Anyone can read `heroBanners` (`allow read: if true;`).
    - Only signed-in users with role `editor`, `admin`, or `super_admin` (from `admins/{uid}` or custom claims) can create, update, or delete banners, with field checks matching the exact fields saved by the app.
  - **`admins/{uid}`**:
    - A signed-in user can read **only their own** `admins/{uid}` document (`allow get: if isSignedIn() && request.auth.uid == uid; allow list: if false;`).
    - App/client writes to `admins` are blocked (`allow write: if false;`).
  - Rules for all other collections remain unchanged, and `allow write: if true` is never used.
- **`src/admin/services/adminHeroBannerService.ts` & `src/pages/admin/AdminHeroBannersPage.tsx`**:
  - Admin banner reads and writes now wait until Firebase Auth has finished loading and a signed-in user's token is ready.
  - `editor` users can also delete banners cleanly, matching the updated `firestore.rules`.
- **Admin UID & Database Display**:
  - Added a **Firebase Admin Session & Database Target** card on `/admin/hero-banners` (with a **Copy UID** button) showing your signed-in **UID**, **Project ID**, and **Database ID**.
  - Added your **UID** and **DB** to the top bar in `src/components/AdminLayout.tsx` and included them in sign-in permission error notices (`src/admin/context/AdminAuthContext.tsx`).

---

## 3. How to Publish `firestore.rules`

Choose **one** of these two methods to publish the complete `firestore.rules` file to **`prime-housing-72330`**:

### Option A: Using the Firebase Console (Easiest)
1. Open [Firebase Console](https://console.firebase.google.com/) and select project **`prime-housing-72330`**.
2. In the left menu, go to **Build → Firestore Database**.
3. Confirm the database dropdown at the top says **`(default)`**.
4. Click the **Rules** tab.
5. Open **`firestore.rules`** from this project, select **all** lines, and copy them.
6. In the Firebase Console Rules editor, select **everything** currently there and **replace it completely** with the contents of `firestore.rules`.
   - Do **not** paste `heroBanners.rules.txt` — publish the full **`firestore.rules`** file.
7. Click **Publish**.

### Option B: Using the Firebase CLI
Run these commands from the project root folder on your computer:

```bash
firebase login
firebase use prime-housing-72330
firebase deploy --only firestore:rules
```

---

## 4. How to Create Your `admins/{uid}` Document

1. Open the Admin Panel in your browser:
   - Sign in on `/admin/login` and open **`/admin/hero-banners`** (if sign-in is blocked because `admins/{uid}` does not exist yet, the red alert box on `/admin/login` will show your exact **Signed-in UID** and **Database ID**).
2. Copy your **Signed-in UID** (e.g., using the **Copy UID** button on `/admin/hero-banners`).
3. In Firebase Console → **`prime-housing-72330`** → **Firestore Database** → **`(default)`** → **Data** tab:
   - Click **Start collection** (or open existing **`admins`** collection).
   - **Collection ID**: `admins`
   - **Document ID**: paste your exact **Signed-in UID** *(do not use Auto-ID)*.
   - Add these fields:
     | Field | Type | Value |
     |---|---|---|
     | `uid` | `string` | Your exact Signed-in UID |
     | `email` | `string` | Your sign-in email in lowercase (e.g., `name@example.com`) |
     | `role` | `string` | `"admin"` or `"editor"` |
     | `active` | `boolean` | `true` |
4. Click **Save**, refresh `/admin/hero-banners`, and upload/publish your hero banner.
