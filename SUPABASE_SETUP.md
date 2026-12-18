# Shared quiz setup (GitHub Pages + Supabase)

This project keeps its booklet on GitHub Pages and stores the shared question bank in Supabase. The owner signs in at:

`https://potatosteak3445.github.io/buku-digital/#editor`

Students can read the quiz from the public site. They can read question data but only the owner account can change it. GitHub Pages does not provide a database itself, so a Supabase project is required before online sharing is active.

## 1. Create the Supabase project and owner account

1. Create a Supabase project and keep its database password private.
2. In **Authentication → Users**, create the owner's user. Disable public sign-ups in the Auth settings; students do not need accounts.
3. Copy the owner's user UUID from the Users page.
4. In **Authentication → URL Configuration**, use `https://potatosteak3445.github.io` as the Site URL and add `https://potatosteak3445.github.io/buku-digital/` to the allowed redirect URLs.

## 2. Create the database and access rules

1. Open **SQL Editor** in Supabase.
2. Run the full contents of [`supabase/setup.sql`](supabase/setup.sql). It creates the schema/policies and adds the owner UUID already supplied for this project to the private `quiz_admins` allow-list.

Row Level Security lets anonymous and signed-in visitors read the question bank. The insert and update policies call `is_quiz_admin()`, so only accounts in the private allow-list can save. The owner allow-list has no client access policies. Do not add open write policies.

## 3. Connect the website

In **Project Settings → API**, copy the project URL and the public **publishable key**. In `assets/js/cloud-config.js`, fill:

```js
window.QUIZ_CLOUD_CONFIG = {
  projectUrl: 'https://YOUR-PROJECT.supabase.co',
  publishableKey: 'sb_publishable_...',
  ownerUserId: 'the-owner-user-uuid',
};
```

The publishable key and owner UUID are public identifiers. Database security comes from the SQL policies and the owner's authenticated session. **Never put a `service_role` or secret key in the website or GitHub repository.**

The page loads the Supabase JavaScript client from jsDelivr, so the online site needs internet access. The project has no server-side code. When Supabase is not configured, direct `index.html` use retains the existing browser-local quiz editor; the GitHub Pages editor stays unavailable until cloud settings are filled in.

## 4. Publish and use

Commit the code and `cloud-config.js` to the repository used by GitHub Pages. Open the site, then use the direct `#editor` link and sign in with the owner account. The editor URL is not the security boundary: authentication plus the database policies are. The normal site has no quiz-management button or footer link. Students load the shared question bank from Supabase; edits saved by the owner are available to them on refresh.

If the database has no bank row yet, the site uses the bundled default questions until the owner saves the first edit. If the online read fails, the quiz falls back to the default bank and shows a notice. Changes made in cloud mode are shared online; they are not stored in each student's local browser.
