# Flow with Shey

A server-rendered yoga timetable, booking inbox and website editor for one instructor. Runs on Node 24 with built-in SQLite, without npm dependencies.

## Railway setup

1. Open [Railway](https://railway.com/new), choose Deploy from GitHub repo and choose ShenukaLK/FlowWithShey on main. Use the Dockerfile and one replica.
2. Attach a persistent volume to this service at **/data** before entering real information. This holds flow.sqlite across deployments. Enable volume backups and test restoring them.
3. In Variables set **ADMIN_PASSWORD** to a unique, randomly generated password of at least 14 characters. Keep it private. The dashboard stays locked until this is set.
4. Deploy and select Settings → Networking → Generate Domain. Open the HTTPS domain. Add **/admin** to sign in. The health endpoint is /health.
5. For a custom domain set **SITE_URL** to its full HTTPS origin, without a trailing slash. Otherwise the app uses RAILWAY_PUBLIC_DOMAIN. Without either, search indexing is disabled. Check /robots.txt and /sitemap.xml before submitting the sitemap to Google Search Console.
6. Keep GitHub automatic deployments enabled for main. Content edits are stored on the volume and update connected browsers through server-sent events. Code deployments do not replace existing content.

## Before inviting students

- Review the four weeks of dated sessions seeded on first start from the supplied timetable. First occurrences carry the example booked counts. Later weeks start empty. Confirm venues, times and rates, including private appointment times. Use Duplicate to schedule the following week or select another date. There is no automatic recurrence.
- In Website settings update the welcome, services, pricing copy, instructor bio and contact details. Tick the pages to show. The home page stays public. Edit each session to change its actual fee. The image is illustrative.
- Enter studio email and WhatsApp under Website settings. Clear both to pause requests. Students can submit a request when either contact is present. Requests are stored even when notification services are unavailable. Check Requests regularly.
- Confirm or cancel in Requests and reply personally to the student. Pending requests do not reserve places. Confirming adds one to the booked count. Cancelling a confirmed place releases one. Total booked includes manual reservations. Inform students directly if you change or cancel a class.
- Keep access private. Review consent and retention arrangements before launch. Cancel and delete test or obsolete requests. Avoid collecting sensitive information in messages.

## Local development

Set ADMIN_PASSWORD in your shell and run npm start. Open http://localhost:3000. Local data defaults to ./data. Use a separate temporary DATA_DIR for tests. Run node --test check.test.js to exercise the booking and capacity rules. Production requires HTTPS. Restarting signs out admins. Do not commit the database, secrets or student data.


## Automatic booking notifications

Under **/admin → Tutorial** you can find day-to-day guidance. To enable automatic delivery, enter the following secrets in Railway service Variables, then deploy. Never store secrets in GitHub or the public website editor.

| Variable | What to use |
| --- | --- |
| RESEND_API_KEY | API key with sending permission from [Resend](https://resend.com/api-keys) |
| EMAIL_FROM | Sender address at a verified Resend domain |
| TWILIO_ACCOUNT_SID | Account SID from [Twilio](https://console.twilio.com/) |
| TWILIO_AUTH_TOKEN | Auth token for that account |
| TWILIO_WHATSAPP_FROM | Registered WhatsApp sender including country code, distinct from the studio receiving number |
| TWILIO_CONTENT_SID | Approved WhatsApp template Content SID from the Twilio Content Template Builder |

Use this template body with the numbered variables in the same order. Supply sample values for approval. Provider approval and messaging fees may apply.

> Flow with Shey booking update — {{1}}. Session — {{2}}. Date — {{3}}. Time — {{4}}. Attendance — {{5}}. Venue or joining details — {{6}}. Student — {{7}}. Reference — {{8}}. Contact — {{9}}. Thank you for practising with us.

Use a full international number for each student. Local numbers beginning with 0 and containing ten digits are treated as Sri Lankan. Student WhatsApp notifications require the student's opt-in. When Twilio is unconfigured, students can instead send the prefilled WhatsApp chat to the studio. Student email needs the email field enabled. The studio receives notifications at the contacts in Website settings. Zoom links are included only on confirmation of online attendance. Enter them in the private Zoom field before confirming.

Check Requests for each provider's status. Accepted indicates the API accepted a send request. Inspect Resend or Twilio logs for delivery. Check provider means an attempt failed or was interrupted. Check logs before retrying to avoid duplicate sends. Retry notifications sends the current booking status only. For urgent changes or unavailable channels contact students directly. Before launch, test with your own contact details and check provider spending limits.

## Overview and past sessions

The dashboard shows upcoming sessions, booked places, booking value at current listed rates and pending requests. The pending count covers all dates. Date and class filters narrow the appointment cards. Open a roster for named requests and manual totals. Listing value is an estimate, not a record of payments.

The calendar shows the previous four weeks of saved classes. Booking closes at the session start in Asia/Colombo. A closed class offers a call and a prefilled WhatsApp chat using the studio number from Website settings, including when the Contact page is hidden. With no number saved, students are prompted to select another date.

## Shared Zoom and calendar

In /admin → Zoom & calendar paste one complete Zoom meeting URL and select Save Zoom settings. This takes precedence over individual links for all existing and new online sessions. Mark classes Online or Both. For Both, turn on the format selector in Website settings so students can choose Online. Leave the shared link blank to use individual links with manual approval.

When instant confirmation is enabled and a shared URL is present, online bookings take a space immediately without payment or identity verification. Pending requests made earlier still require manual approval. In-person bookings always require confirmation. Each booking has a unique private page. Anyone with that page address can access the confirmed joining details. Cancelling disables that page but cannot revoke a previously copied Zoom URL or remove imported events. Use a Zoom waiting room for a shared meeting.

The private page provides Google Calendar and .ics options. Confirmed email notifications include a calendar attachment. Set SITE_URL to your HTTPS address if RAILWAY_PUBLIC_DOMAIN is unavailable. Email and WhatsApp delivery require the provider settings described above. After a schedule change have clients revisit the page and replace their saved events.

## Publishing events and photos

In Workshops and Retreats, choose + Workshop or + Retreat. Save as Hidden to keep a draft. Set an end date and time for multi-day stays. Choose Open and save to accept booking requests. Enable the Workshops and Retreats page in Website settings for public visibility.

Use Page photos to upload a portrait, up to three gallery images and page banners. The browser resizes uploads to WebP. Photos share the SQLite database on the persistent volume, so include it in backups.

## Shey Studio mobile app

Open /studio/ over HTTPS and add the app to the phone’s Home Screen. Sign in with the admin password. Sessions last eight hours or up to seven days on a trusted device if selected. Restarting the service ends sign-ins. The dashboard requires a network connection. No client records are cached for offline use.

Under More, enable and test alerts on each device. Push keys and subscriptions live in the same SQLite volume as the website. New requests and instant confirmations trigger generic alerts without client information. Alerts are independent of the login expiry. Use Disable alerts or sign out in the app to disconnect this device. Set SITE_URL to the public HTTPS origin on other hosts.

Bookings → Send reminder prepares an editable WhatsApp draft. The studio operator finishes sending in WhatsApp. This does not schedule or automatically send a client reminder.

## Client app

Open /practice/ on a phone and choose Install. The website links to the app and offers a dismissible invitation. Not now snoozes the invitation for 14 days in that browser. Only the client app has the /practice/ service worker. Booking data is network-only.

Clients can book without an account. Remember me is optional and uses an HttpOnly cookie to access recent saved bookings and prefill details on a personal device for up to 90 days. My bookings → Forget this device clears access in that browser without cancelling bookings. Bookings from other browsers are not imported.

Page photos covers the homepage, schedule, services, pricing, About Shey, workshops and retreats, contact, both apps and the admin login. Upload individual workshop and retreat photos in the event editor.

## Editing the four public pages

Services, Pricing, About Shey and Schedule have dedicated tabs in Admin. Existing page text is converted into entries on first launch. Edit page controls the heading, introduction, search description and page visibility. Page photos manages the cover and gallery. Entries can be added, edited, moved, duplicated as drafts, hidden, published or permanently deleted. Drafts are excluded from public data.

Pricing offers are independent of actual session fees. The optional automatic class guide and scheduled rates read upcoming sessions. Change those details under Schedule. A schedule notice also appears above the home page timetable. Sessions with pending requests or booked places must be cleared before deletion. Hide a session to take it off the site without deleting its records.
