# Deploying to Cloudflare Workers Static Assets

The project has no Worker script, only static files. At the time of writing, Cloudflare does not charge for static asset requests on the free plan. Dashboard labels change, so treat the menu names below as a guide, and check current limits at https://developers.cloudflare.com/workers/static-assets/.

## 0. Before the first deploy

1. Copy `.env.example` to `.env` and set `PUBLIC_CONTACT_EMAIL` or `PUBLIC_CONTACT_ENDPOINT`.
2. If your canonical address is not `https://www.genstratum.com`, change `SITE_URL`.
3. Read `docs/approvals.md`.

## 1. Deploy from the terminal

This also creates the Worker, so there is nothing to create by hand.

```bash
npm ci
npx wrangler login     # opens the browser; no token is stored in the project
npm run deploy
```

If you have several Cloudflare accounts, set `CLOUDFLARE_ACCOUNT_ID` in your shell. Do not commit it. The Worker is named `genstratum-website` in `wrangler.jsonc`.

Wrangler prints a `*.workers.dev` address. Review the site there first. Search engines are told not to index it.

`npm run deploy:dry` builds and validates without uploading.

## 2. Or connect GitHub

1. Push this folder to your own repository.
2. Cloudflare dashboard: **Workers & Pages**, **Create**, import a repository.
3. Worker name: `genstratum-website`. It must match `wrangler.jsonc`.
4. Build command: `npm run preflight && npm run build`
5. Deploy command: `npx wrangler deploy`
6. Build variables: `PUBLIC_CONTACT_EMAIL` or `PUBLIC_CONTACT_ENDPOINT`, and `SITE_URL`.

Pushes to the production branch deploy. Other branches can produce preview URLs.

## 3. Add the domain

**The domain already has a live website and may handle your email.** Before you change nameservers, export every DNS record from the current provider and confirm that MX, SPF, DKIM and DMARC records exist in Cloudflare. Missing records stop email.

1. **Add a domain** in Cloudflare on the Free plan. Check the imported DNS records.
2. Change the nameservers at your registrar to the two Cloudflare gives you. Wait until the domain shows as active.
3. Remove the old `www` A or CNAME record. A custom domain cannot be added while one exists.
4. Worker, **Settings**, **Domains & Routes**, **Add**, **Custom domain**: `www.your-domain`. Cloudflare creates the DNS record and certificate. You can keep this in code instead with the commented `routes` block in `wrangler.jsonc`; use one method, not both.

## 4. Root to www

`www` is canonical. `_redirects` cannot match hostnames, so use a redirect rule:

1. DNS: replace the old root record with a proxied placeholder: type `A`, name `@`, content `192.0.2.1`, proxy on.
2. **Rules**, **Redirect Rules**, create:
   - When: `(http.host eq "your-domain")`
   - Then: dynamic, `concat("https://www.your-domain", http.request.uri.path)`
   - Status 301, preserve query string.

## 5. HTTPS

- **SSL/TLS**, **Edge Certificates**: turn on **Always Use HTTPS**. Set the minimum TLS version to 1.2.
- The site sends `Strict-Transport-Security` for one year, without `includeSubDomains`, so other subdomains are unaffected. Add that or preload only once every subdomain supports HTTPS.

## 6. Verify

```bash
curl -sI http://your-domain/about/          # redirect to https
curl -sI https://your-domain/about/?a=1     # 301 to https://www.your-domain/about/?a=1
curl -sI https://www.your-domain/           # 200, content-security-policy, strict-transport-security
curl -sI https://www.your-domain/nope       # 404
curl -sI https://www.your-domain/support    # 301 to /contact/
curl -sI https://www.your-domain/_astro/FILE.js   # immutable; request twice for cf-cache-status: HIT
openssl s_client -connect www.your-domain:443 -servername www.your-domain </dev/null 2>/dev/null | openssl x509 -noout -issuer -dates
```

**Global delivery.** The `cf-ray` response header ends in the airport code of the data centre that answered, such as `BOM`, `FRA` or `IAD`. Test from several regions with a free tool such as WebPageTest or Globalping: the code should change with the region. Then run PageSpeed Insights, and submit `https://www.your-domain/sitemap-index.xml` in Google Search Console.

## 7. Roll back

```bash
npx wrangler deployments list
npx wrangler rollback              # previous version
npx wrangler rollback VERSION_ID   # a specific one
```

Or in the dashboard: the Worker, **Deployments**, choose a version, **Rollback**. HTML is revalidated on every visit, so visitors get the restored version straight away. With GitHub connected, also revert the commit, or the next push will deploy it again.

## Connecting the contact form

Set `PUBLIC_CONTACT_ENDPOINT` to an HTTPS URL that accepts a JSON POST with `topic`, `name`, `email`, `company` and `message`, returns a 2xx status, and allows your origin through CORS. The build adds that origin to the Content-Security-Policy. Spam protection belongs on the endpoint.
