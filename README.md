# Cloudflare for Aides

Inspect selected Cloudflare resources. Requires Aides 0.8.0 or later with the Cloudflare host adapter. Installation in production requires a signed official recommendation.

## Connect on the workspace host

1. Enable this installation in the intended Area. In Connections choose Cloudflare, enter the exact 32-character lowercase hexadecimal **Account ID** from Cloudflare and use a resource-restricted API token. Never use the Global API Key or paste credentials in Chat. Use OAuth only when Aides offers an approved client. The package contains no OAuth registration, credentials or configurable endpoints.
2. Enter only the Aides scopes needed below. Also grant corresponding [provider permissions](https://developers.cloudflare.com/fundamentals/api/reference/permissions/) for the chosen resources. A local connection status only checks credential availability. Cloudflare may still restrict individual requests.
3. Bind the connector to one account, the intended operations and an exact selector. Use a separate binding for each resource, account and privilege level. Connect pages and widgets to their matching binding. A result in a list never grants access to it. Copy IDs from the dashboard and verify account ownership even when names match.

| Resource selector | Operation | Aides scopes |
| --- | --- | --- |
| Account ID | zones | zone.read |
| Account ID/Zone ID | zone | zone.read |

## Data and removal

Only the workspace host contacts https://api.cloudflare.com. The package has no local dataset, scripts or migration. Remove the binding or disable the Area to stop access. Disconnect the account on the host and revoke the token in Cloudflare separately. Removal leaves Cloudflare data, approved changes, workspace receipts and existing Chat records intact. Verify grants again after rotation or a version change.

## Development

Use Node 24.12+ with a reviewed components checkout supporting host v1 and the 0.8.0 minimum. Set AIDES_COMPONENT_CLI to its absolute cli/index.mts path. Keep workflow references on the same reviewed public commit and verify compatibility before release.

~~~sh
for command in inspect validate locales test
do
  node "$AIDES_COMPONENT_CLI" "$command" component || exit 1
done
node "$AIDES_COMPONENT_CLI" test component test/fixtures/contracts.json
node --test test/*.test.mjs
node "$AIDES_COMPONENT_CLI" package component dist
node "$AIDES_COMPONENT_CLI" verify dist/*.zip dist/*.sha256
~~~

Use synthetic fixtures in an isolated debug workspace. Never test against a production zone.
