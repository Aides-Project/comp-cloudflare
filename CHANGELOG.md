# Changelog

## Unreleased

## 1.1.0

### Added

- Review zone traffic in Chat using the authorized Cloudflare report. See the reporting window, 24-hour request counts and gaps without rerunning the query or granting write access.

### Changed

- Requires Aides 0.8.3 or later. Existing account and zone permissions are unchanged.

### Improved

- Explain resource-limited token access, optional read-only OAuth and separate approval for changes in English and Simplified Chinese.
- Add connection and result status translations for compatible hosts.
- Test the existing connector contract against credential and permission overrides.

## 1.0.0

### Added

- Add account status and scoped zone browsing.
- Add bilingual account, zone, DNS, analytics, Workers, Pages and R2 pages with on-demand reads and an optional scheduled snapshot.
- Bind DNS reviews to the selected record and prior version. Limit purges to explicitly reviewed URLs.
- Add the inspection Skill, five scoped widgets, an English and Chinese workflow guide and synthetic analytics checks.
