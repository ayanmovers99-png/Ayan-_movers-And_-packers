# Ayan Movers & Packers — Netlify + Supabase website

**Brand:** Navy blue, gold and white  
**Tagline:** Your Move, Our Responsibility.  
**Location:** Al Rashidiya 2, Ajman, United Arab Emirates  
**Coverage:** All UAE · 24/7  
**Phone / WhatsApp:** +971 56 331 2936  
**Business email:** ayanmovers99@gmail.com

This project continues the existing Ayan Movers website. It preserves the supplied Search Console verification tag, original brand identity, calculator/pricing logic and the original site at `public/legacy-home.html`.

## Current application features

- English public pages: Home, About, Services, seven service detail pages, Gallery, Blog, Contact, Quote, Privacy and Terms.
- Arabic RTL public pages under `/ar/`, including home, About, Services, all seven service detail pages, Gallery, Blog, Contact, Quote, Privacy and Terms.
- Responsive shared navigation/footer on public content pages, WhatsApp shortcuts, mobile navigation and cookie-consent UI.
- Supabase-backed quotation form; moving date is converted to SQL `NULL` when left blank.
- Supabase-backed blog list, latest posts and article pages with clean `/blog/<slug>` URLs, dynamic SEO metadata and native share/copy-link controls. Article body is rendered as escaped plain text to avoid stored HTML injection.
- Admin login with Owner and Editor roles.
- Dashboard: overview metrics, blog posts, customer enquiries, media library, Owner-only service and offers management, Owner-only staff invitations/removal and Owner-only public contact settings.
- Image/video uploads to the existing `site-media` bucket, 25 MB UI limit, allowed MIME types checked in the browser and Storage RLS.
- Netlify Functions: safe public config, Owner-only Editor invitation, Owner-only staff list/removal, server-side enquiry email notification and hourly scheduled publishing.
- Dynamic service catalogue on the public Services page, timed public offers on the homepages, public gallery reads uploaded media, public contact settings applied to phone/email links.
- SEO metadata, MovingCompany JSON-LD, robots file and a dynamic sitemap function that includes published blog URLs.
- Optional GA4, Meta Pixel, Google Ads and Facebook/Instagram profile links via environment variables. Optional analytics tags are loaded only after cookie acceptance.

## Important role behaviour in the already-installed database

The current Supabase RLS policy allows an Editor to create and edit their own **drafts**. Only an Owner can publish, schedule or delete posts. The dashboard intentionally follows that installed database policy. If the business later wants Editors to publish posts after approval, that requires a separate reviewed database policy migration; do not just remove the UI restriction.

## 1. Supabase is already set up — do not run the schema again

You confirmed that the SQL schema has already executed and that the Owner account and `site-media` bucket exist. The canonical schema file remains in `supabase/schema.sql` for project reference, but **do not re-run it as part of this continuation**. The new Offers feature requires one small additive migration at `supabase/migrations/002_offers.sql`; run only that migration once in Supabase SQL Editor. It creates only the `offers` table and its RLS policies, and does not rebuild or reset your existing tables.

Before connecting Netlify, confirm in Supabase:

1. Open **Authentication → Users** and confirm your Owner account exists.
2. Open **Table Editor → profiles** and confirm that the matching user UUID has `role = owner`.
3. Open **Storage** and confirm the bucket is named exactly `site-media`.
4. Under **Authentication → URL Configuration**, set the Site URL to your final HTTPS domain after you connect it. Add your Netlify site URL to Redirect URLs while testing. Use your actual site URL; do not leave example domains in production.

If the profile exists but its role is `editor`, the account is not an Owner yet. Promote only your trusted Owner account using its Auth UUID in the Supabase SQL Editor; do not change the role of the Editor account.

## 2. Find the Supabase URL and public key

You do **not** need to send these values in ChatGPT.

In the Supabase dashboard:

- Open your project.
- Go to **Project Settings → API** (on some dashboard layouts, open **Settings → API Keys**).
- Copy the **Project URL**. It looks like `https://<project-ref>.supabase.co`.
- Copy the **Publishable key** (starts with `sb_publishable_`) or the legacy **anon public** key. Either is intended for browser use when RLS is enabled.

The website retrieves these public values from `/.netlify/functions/public-config`. It does not hard-code the key into the HTML or JavaScript. The function never returns the service-role key.

## 3. Netlify environment variables

In Netlify, open your site → **Site configuration → Environment variables** (or **Project configuration → Environment variables**, depending on the UI) and add:

| Variable | Value | Where it is used |
|---|---|---|
| `SUPABASE_URL` | Supabase Project URL | Browser config function + server functions |
| `SUPABASE_ANON_KEY` | Supabase anon public key | Browser-safe config + server auth checks |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service_role secret | Server-side functions only |
| `SITE_URL` | Final canonical HTTPS domain | Dynamic sitemap |
| `ENQUIRY_NOTIFICATION_EMAIL` | `ayanmovers99@gmail.com` | Enquiry alert recipient |
| `RESEND_API_KEY` | Resend API key | Optional email notifications |
| `RESEND_FROM_EMAIL` | Verified sender, e.g. `Ayan Website <website@your-domain>` | Optional email notifications |
| `GOOGLE_ANALYTICS_ID` | GA4 measurement ID | Optional tracking after consent |
| `META_PIXEL_ID` | Meta Pixel ID | Optional tracking after consent |
| `GOOGLE_ADS_ID` | Google Ads tag ID | Optional tracking after consent |
| `GOOGLE_ADS_CONVERSION_LABEL` | Conversion label from Google Ads | Optional lead conversion event |
| `FACEBOOK_URL` | Actual company Facebook profile URL | Optional social link |
| `INSTAGRAM_URL` | Actual company Instagram profile URL | Optional social link |

You can use `SUPABASE_PUBLISHABLE_KEY` instead of `SUPABASE_ANON_KEY` if your project only provides the new publishable key. The server functions support either name for the public key.

**Never place `SUPABASE_SERVICE_ROLE_KEY`, Resend API keys, or any other secret in `public/`, `config.js`, HTML, browser JavaScript, GitHub, or a chat message.** The service-role key belongs only in Netlify environment variables because it bypasses RLS.

After changing environment variables, trigger a new Netlify deploy so the functions receive the updated values.

## 4. Netlify deployment

1. Extract this ZIP on your computer.
2. Create a **private** GitHub repository and upload the contents of the `ayan-movers` folder (not the outer ZIP directory).
3. In Netlify choose **Add new site → Import an existing project** and connect the private repository.
4. Netlify reads `netlify.toml`. Build command: `npm run build`; publish directory: `public`; functions directory: `netlify/functions`.
5. Add the environment variables listed above.
6. Deploy the site.
7. Open the deployed URL and test the homepage, quote form, blog, gallery and `/admin/login.html`.

For local development, install Node.js, open a terminal in the project folder, run `npm install`, copy `.env.example` to `.env` and fill it locally, then run `npm run dev`. Never commit `.env`.

## 5. Custom domain and HTTPS

1. In Netlify open **Domain management → Add a domain** and enter the domain you own.
2. Follow the exact DNS records shown by Netlify at your domain registrar.
3. Wait for DNS verification and the Netlify TLS certificate; confirm the site opens using `https://`.
4. Set `SITE_URL` in Netlify to the final HTTPS domain and redeploy.
5. Replace `https://YOUR-DOMAIN` in `public/robots.txt` with the final domain. The sitemap is served dynamically at `/sitemap.xml` and includes published posts.
6. Submit `https://YOUR-DOMAIN/sitemap.xml` in Google Search Console. The original Search Console verification meta tag is preserved on the English homepage.

## 6. Owner and Editor accounts

- Sign in at `/admin/login.html` using the existing Owner email and password.
- The Owner opens **Users**, enters the Editor's email and sends an invitation.
- The Editor accepts the Supabase email invitation and sets their own password.
- The Owner can view staff profiles and remove Editor accounts from the dashboard.
- Owner role assignment is not exposed as a dashboard button. This is intentional; do not let an Editor promote themselves.

The Supabase Auth email provider and redirect URLs must be configured for invitation emails to work reliably. If email confirmation/invitation mail is not arriving, configure SMTP in Supabase Auth settings.

## 7. Blog, media and customer enquiries

- Owner: create/edit/delete posts, publish now, schedule future posts, manage services/offers/settings, invite/remove Editors, upload and delete media, review enquiries.
- Editor: create/edit their own drafts and upload media. The current installed RLS does not allow Editor publish/schedule actions.
- Scheduled publishing runs hourly through the Netlify Scheduled Function. A post may publish on the next hourly run after its scheduled time; confirm that scheduled functions are supported for the Netlify plan in use.
- Public visitors can submit quote enquiries but cannot read customer records. Authenticated Owner/Editor accounts can review enquiries and change status.
- Email alerts require a Resend account, API key and a verified sender domain. The enquiry is saved in Supabase even if the email provider is not configured or fails.
- The public Gallery shows uploaded media from the `site-media` bucket. Use only actual company images when describing completed work; generic stock photos are illustrative only.

## 8. Language and SEO notes

- English pages use root paths; Arabic RTL pages are under `/ar/`.
- The Arabic quote form stores values using the same database enum values as the English form.
- Blog article text appears in the language used by the author. The current installed `posts` table has one title/body set, not separate English and Arabic content columns. To publish bilingual versions, create a separate post in each language or plan a reviewed database migration later.
- The sitemap includes public static pages and published blog post URLs. Search ranking is not guaranteed.
- Privacy and Terms pages are business-specific drafts and should be reviewed against actual company processes and UAE legal requirements before launch.
- No customer testimonials, certifications, completed-job statistics or company project claims have been fabricated.

## 9. Build and QA status

Run `npm run build` before deployment. It checks required files, all local HTML links and JavaScript syntax. This is a static build check; it is not a substitute for live Supabase authentication, RLS, storage, email, scheduled publishing or real-device tests.

Live tests still required after Netlify environment variables and domain are configured:

- [ ] Owner login and logout
- [ ] Editor invitation and login
- [ ] Editor cannot access Owner tabs or publish/schedule posts
- [ ] Owner can publish and schedule posts
- [ ] Published posts appear on the public Blog and homepage
- [ ] Upload image and video; verify public URL; verify Editor cannot delete media
- [ ] Public visitor can submit quote form with blank moving date
- [ ] Anonymous visitor cannot read enquiries
- [ ] Staff can change enquiry status and use phone/WhatsApp shortcuts
- [ ] Service changes appear on public Services page
- [ ] Offer creation/editing and active date windows work; active offers appear on both homepages
- [ ] Contact settings update phone/email links on public pages
- [ ] Email notification works after Resend configuration
- [ ] Scheduled post publishes on the next scheduled function run
- [ ] English and Arabic pages render correctly on mobile and desktop
- [ ] Gallery displays uploaded media
- [ ] Cookie consent gates optional analytics/advertising tags
- [ ] Custom domain, HTTPS, robots, sitemap and Search Console verified

The project is prepared for Netlify deployment, but it is not described as live-production-tested until the above account-dependent checks have been run.
