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
- Add a WhatsApp number with country code and digits only when ready. Leave it empty to pause requests. Test a booking yourself. The website stores one pending request and opens a prefilled WhatsApp chat. Students must press Send. WhatsApp delivery is not tracked.
- Confirm or cancel in Requests and reply personally to the student. Pending requests do not reserve places. Confirming adds one to the booked count. Cancelling a confirmed place releases one. Total booked includes manual reservations. Inform students directly if you change or cancel a class.
- Keep access private. Review consent and retention arrangements before launch. Cancel and delete test or obsolete requests. Avoid collecting sensitive information in messages.

## Local development

Set ADMIN_PASSWORD in your shell and run npm start. Open http://localhost:3000. Local data defaults to ./data. Use a separate temporary DATA_DIR for tests. Run node --test check.test.js to exercise the booking and capacity rules. Production requires HTTPS. Restarting signs out admins. Do not commit the database, secrets or student data.

