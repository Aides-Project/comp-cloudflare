# Cloudflare for Aides

## Overview

Use Cloudflare in Aides to check a site's traffic, investigate errors or review a DNS change. Each Area uses only the accounts, resources and operations you select. Review each change before Aides submits it to Cloudflare.

## Features

- Inspect zones, nameservers, DNS records, certificate status and protection settings.
- Check Worker versions, Worker and Pages deployments, and R2 usage.
- Check requests and errors over 24 hours or seven days. Read zone cache hit rates and security event counts.
- Use the **Inspect Cloudflare** Skill in Chat, view five status and analytics widgets or authorize scheduled read-only snapshots.
- Review one DNS record at a time or clear the cache for up to ten exact URLs. You cannot deploy code, purge a whole zone, edit protection policies or change account settings.

## Getting started

1. Install **Cloudflare** from the signed official catalog in Aides and enable it in the intended Area.
2. Open **Settings → Accounts → Add account** in the target workspace and choose **Cloudflare**. You can also use **Connect account** in component settings. Copy the 32-character lowercase hexadecimal **Account ID** from Cloudflare. A Zone ID has the same format but identifies a different resource.
3. For a first read, choose **API Token** and enter a restricted token with **Zone Read** in the secure field. Select **Read zones** in Aides. Never use a Global API Key or paste credentials in Chat.
4. Bind the account's **List zones in this account** operation to the Account ID in your Area. Open **Cloudflare account** and list the zones. To inspect one, bind **Zone and nameservers** to its exact Account ID/Zone ID and open **Zone and protection**.

## Examples

### Check traffic in Chat or a widget

Ask “How many requests and errors did this zone have over the last seven days?” or “这个域名过去七天有多少次请求和错误？” Choose the relevant binding before reading. Use Inspect Cloudflare to check the reporting window, missing periods and source before sharing a report. The equivalent UI action is Refresh 7-day totals. For changes ask to review a single record. Avoid sharing sensitive values in Chat.

In version 1.1.0, the read-only Chat chart uses the approved traffic result for the selected zone. Check the zone name, range, source, sampling and retrieval time. Each point covers 24 hours starting at the displayed UTC time. Missing counts and periods after a rate limit have no known value. Only a reported zero means no requests. If access expires, check the binding before requesting a new report. Opening **Zone traffic** needs its own authorized View binding. The card cannot change DNS or clear the cache.

The two zone analytics widgets show traffic and cache hit percentage. One Worker widget shows requests and errors. Zone and certificate widgets show current status. Bind each to one resource with the corresponding read operation. Check the retrieval timestamp and status before use.

### Inspect lists and reports

Open the account page and choose the list to read. Copy the returned next page or cursor into the continuation field on the same binding. Use the same list when continuing. In **DNS records**, enter the page number, starting at 1, and press **Search**. Use the reload button to read fresh data after a change.

Open Zone traffic or Worker analytics for the rolling seven-day view. Read the dates, time zone, scope, source, sample limits and retrieval time with the totals. Use the 24-hour action for a shorter view. Zone errors count 5xx responses. Missing measures remain unavailable. Interpret empty as no returned entries, partial as incomplete coverage, restricted as a permission or plan limit and unavailable as a service failure. For rateLimited wait at least the returned retry interval. Check uncertain results against a fresh read.

To schedule a 24-hour read with a restricted API token, grant refresh on a zone or Worker binding with the same analytics scopes. Add a read-only rule in Aides with the exact resource, an explicit schedule, network permission and budget. Disable the rule to stop refreshes.

### Review a change

Use a restricted API token. Grant zone.read plus dns.read and dns.write for DNS changes, or zone.read plus cache.purge for cache purges. Use a separate narrow binding for each. Check Cloudflare permissions separately.

- In DNS records, select an entry and compare the existing and proposed full name, value, TTL and proxy setting. The record type stays fixed. Review deletion against the original record. To add an A, AAAA, CNAME or TXT record, open Add a DNS record and fill all fields. Use a lowercase ASCII name and a single quoted line for TXT. TTL 1 means automatic. Manual TTL is 60–86400 seconds. Proxied records require TTL 1. Do not proxy TXT.
- Approve one operation at a time. Aides checks the bound account, zone and prior record before submission and verifies the result. Provider changes between checks can still race. Stop on conflict, reload and compare records. If the receipt is uncertain, check DNS and provider history without repeating the write.
- Open Clear cached URLs. Check the zone. Enter one to ten unique HTTPS URLs in that zone and choose the button beneath the last intended URL. Review the count and complete URL list. Avoid wildcards, credentials, fragments and signed or sensitive links. A purge can increase origin load. Accepted means Cloudflare acknowledged the request. Check cache behavior separately. Do not repeat uncertain purges.

## Requirements

For version 1.1.0, use Aides 0.8.3 or later with the Cloudflare host adapter, a network connection and access to a Cloudflare account. Your role, provider plan and permissions determine which results Cloudflare returns. For operations beyond zone and DNS reads, use a restricted token with the corresponding permissions. Compatible hosts may also offer read-only OAuth.

## Permissions

### Restricted API token

Keep existing token connections or [create a user API token](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/) limited to the selected resources. Choose API Token and enter it only in the secure field. Never use a Global API Key. To inspect zones, enable Read zones in Aides and grant Zone Read in Cloudflare. To inspect records, also select Read DNS records and grant DNS Read. Neither action needs account settings or write access.

**Check local connection** reports only credential availability. On hosts supporting token tests, testing a zone-only token checks whether it is active. If you grant account.read, the test checks the selected account and needs Account Settings Read. To confirm access to a particular zone, read its status and verify its ID and parent account. Never use a DNS change or cache purge as a test.

### Optional read-only OAuth

Only compatible hosts with a reviewed client and trusted official installation can offer OAuth. Existing tokens stay independent. To opt in, create a separate OAuth connection. Confirm the application, selected account and requested permissions in the browser on the initiating device. The workspace host manages credentials and renewal. This package contains no registration, credentials or configurable endpoints.

| Aides permission | Cloudflare OAuth scope | Purpose |
| --- | --- | --- |
| account.read | account-settings.read | Confirm access to the exact account |
| zone.read | zone.read | List zones and read zone details |
| dns.read, optional when offered | dns.read | Read records for the bound zone |

The host also requests offline_access to renew the connection. If the account is unavailable, check membership and administrator policy. If you want fewer permissions, deselect optional access in Aides before starting authorization. A different grant can cause sign-in or renewal to fail. For other operations, choose a separately authorized token connection. OAuth never permits writes, cache purges or scheduled analytics in this component.

### Bind resources in an Area

Enable the installation in the intended Area. Bind the connector to one account, the intended operations and an exact selector. Use a separate binding for each resource, account and privilege level. Connect pages and widgets to their matching binding. A result in a list never grants access to it. Copy IDs from the dashboard and verify account ownership even when names match.

| Resource selector | Operation | Aides scopes |
| --- | --- | --- |
| Account ID | zones | zone.read |
| Account ID/Zone ID | zone | zone.read |
| Account ID/Zone ID | settings, certificates, dns | zone.read plus settings.read, ssl.read or dns.read respectively |
| Account ID/Zone ID | traffic, security | zone.read and analytics.read |
| Account ID | workers, pages, buckets | account.read plus workers.read, pages.read or r2.read respectively |
| Account ID/worker/script name | versions, deployments | account.read and workers.read |
| Account ID/worker/script name | workerstats | account.read and analytics.read |
| Account ID/pages/project name | pagedeployments | account.read and pages.read |
| Account ID/r2/bucket name | usage | account.read, r2.read and analytics.read |

The table lists local operation requirements. OAuth always requires both account.read and zone.read. For API tokens, grant the corresponding [Cloudflare permissions](https://developers.cloudflare.com/fundamentals/api/reference/permissions/) only on the selected resources. Use service-specific read permissions for settings, certificate packs, Workers scripts, Pages projects, R2 and analytics as applicable.

### Data and removal

The workspace host sends API requests to `https://api.cloudflare.com`. OAuth uses the [Cloudflare authorization service](https://developers.cloudflare.com/fundamentals/oauth/integrate-with-cloudflare/). The package has no local dataset, scripts or migration. Remove the binding or disable the component in the Area to stop access there. In Settings → Accounts, disconnect the relevant connection and review the result. Revoke manual tokens separately in Cloudflare. For OAuth, [review the application authorization](https://developers.cloudflare.com/fundamentals/oauth/authorizing-an-application/) and revoke any remaining grant. Check for other connections using the same authorization first. Removal leaves Cloudflare data, approved changes, workspace receipts and existing Chat records intact. Verify grants again after rotation or a version change.

## Development

Use Node 24.12+ with a reviewed components checkout supporting host v1 and chatSummary v1. The current public workflow pin predates chat cards. For local development set AIDES_COMPONENT_CLI to the absolute CLI path in a reviewed checkout with chat support. Update all workflow references together after those tools are published.

~~~sh
: "${AIDES_COMPONENT_CLI:?Set the absolute path to the reviewed chat-capable CLI}"
export AIDES_COMPONENT_CLI
for command in inspect validate locales test
do
  node "$AIDES_COMPONENT_CLI" "$command" component || exit 1
done
for suite in test/fixtures/contracts*.json
do
  node "$AIDES_COMPONENT_CLI" test component "$suite" || exit 1
done
node --test test/*.test.mjs
node "$AIDES_COMPONENT_CLI" package component dist
node "$AIDES_COMPONENT_CLI" verify dist/*.zip dist/*.sha256
~~~

Use synthetic fixtures in an isolated debug workspace. Never test against a production zone.

The fixtures under `test/fixtures` are synthetic and stay outside the installed package. For interface changes, keep English as the source and preserve the parameter names in zh-Hans. A third locale can translate individual keys with English fallback. The CLI preview uses an isolated AIDES_DESKTOP executable.

~~~sh
node "$AIDES_COMPONENT_CLI" preview component views/traffic.json normal test/fixtures/preview.json zh-Hans
~~~

## Contributing

Read the [contribution guide](CONTRIBUTING.md) and [development checklist](AGENTS.md). Include synthetic regression cases and describe any permission or compatibility changes in the [changelog](CHANGELOG.md). See **Unreleased** for changes since the last signed package.

Official installations use the signed catalog only. GitHub Releases document changes for subscribers. The independent fork workflow can publish its own ZIP and checksum separately.

## License

[MIT](LICENSE). Keep the copyright and permission notice with copies.
