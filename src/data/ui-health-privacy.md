UI Health is a local-first Chrome extension that checks web pages on demand for runtime errors,
accessibility issues, layout problems, and performance signals.

## Data collection and transmission

- **No account, no backend, no analytics, no telemetry.** UI Health does not collect, sell, share,
  or transfer your browsing history, page contents, DOM, cookies, credentials, or screenshots to
  any server. The one exception is an optional provider key that you enter yourself for the CVE
  lookup described below.
- **Scans run locally in your browser.** When you click **Check this page**, UI Health loads the
  chosen address in a temporary background tab inside your local Chrome profile (or inspects your
  open tab in read-only mode if you opt in), runs bundled local checks, and displays the report in
  an extension tab.
- **Page outline capture:** For the report's **Show evidence** view, UI Health records a measured page
  outline: page and viewport sizes, block geometry and finding marks only. It contains no text,
  selectors or URLs. The outline stays in the open report tab and is excluded from exports, prompts,
  printouts and saved history.
- **Optional CVE lookup (off by default):** Only when you explicitly check **Check known CVEs**,
  UI Health detects client-side library package names and version strings (up to 10 libraries,
  e.g. `jquery` `3.3.1`) and queries the selected CVE providers:
  - OSV (`api.osv.dev`, data under CC-BY 4.0): the package name, `npm` as the ecosystem, and the
    version.
  - GitHub Advisory Database (`api.github.com`): the package name and version (`name@version`) as
    a query parameter, and your optional GitHub token as a request header.
  - Retire.js (`raw.githubusercontent.com/RetireJS/retire.js`): UI Health fetches the public
    repository data and matches libraries locally; no library data is sent.
  - NVD (`services.nvd.nist.gov`): a CPE name derived from the library, and your optional NVD API
    key as a request header.

  No page content, visited page URLs, DOM, cookies, or personal data are sent.
- **Optional same-origin link checks (off by default):** Only when you enable **Clicks & submits**
  on a test site, UI Health requests up to 12 same-origin links with `credentials: "omit"` and
  skips state-changing paths such as logout or unsubscribe links.

## Local browser storage

UI Health stores optional user data strictly locally inside your browser profile's extension Web
Storage (never synced across devices and never readable by websites). Saved scan history and policy
are disabled in incognito.

- **Manual scan history (`ui-health:history:v1`):** Saved only when you click **Keep this scan**.
  Stores a privacy-reduced snapshot (SHA-256 hash of the scan URL, numeric timestamp, hashed finding
  and element identities, rule IDs, severities, and coverage statuses). Raw URLs, page text, element selectors,
  console text, network bodies, and screenshots are never stored. Bounded to 40 snapshots and
  expired after 30 days.
- **Temporary recheck (`ui-health:recheck:v1`):** Tab-scoped `sessionStorage` for **Verify**
  and **Check again**; expires after 5 minutes or when the tab closes.
- **Verify results (`ui-health:verify:v1`):** Tab-scoped `sessionStorage` that remembers which
  findings a recheck reported as fixed or still failing, using the same privacy-reduced entries as
  scan history. Cleared when the tab closes.
- **Display choices:** `ui-health:show-minor:v1` (tab-scoped) remembers whether you opened the list of
  minor items for a page, under a short hash of its address. `ui-health:debug-bar-notice:v1`
  remembers that you have seen the notice about Chrome's debugging bar.
- **User policy and suppressions (`ui-health:policy:v1`):** Stores your chosen presets, custom
  thresholds, rule overrides, and false-positive waivers when you edit **Policy & rules**. A waiver
  can include the site origin, page path, element selector, and the reason you typed.
- **CVE lookup cache (`ui-health:cve-cache:v1`):** Stores recent optional CVE provider results for
  24 hours: the provider name, detected package name and version (`name@version`), advisory
  results returned by the provider, and fetch/expiry timestamps. It never stores page URLs, page
  text, DOM, cookies, or API keys. Bounded to 200 entries.
- **Optional CVE provider API keys (`ui-health:cve-settings:v1`):** Optional NVD API key and GitHub
  token entered in the popup are stored locally only. They are sent as request headers only to
  their canonical origins (`services.nvd.nist.gov` and `api.github.com`), and are never included
  in reports, exports, handoffs, or scan history.

You can clear saved history at any time via the report **⋯** menu → **History & saved scans** →
**Clear history**, reset your policy in **Policy & rules → JSON config → Reset to defaults**, or
remove all extension data by uninstalling UI Health from `chrome://extensions`.

## Screenshots and exports

- Highlighted finding screenshots are kept in memory for the open report tab only and discarded
  when the tab closes. They are never saved to storage and never included in JSON, Markdown, SARIF,
  or printed exports.
- The page outline is kept in the open report tab only. It records block geometry and finding marks
  only (no text, selectors or URLs) and is excluded from JSON, Markdown, SARIF, prompts, printed
  receipts and saved history.
- Exports sanitize URLs (origin and path only; query strings, fragments, and credentials removed)
  and redact common secrets (emails, JWTs, bearer tokens, `key=value` secrets, long hex tokens).
  Always review any exported file or copied image before sharing it.

## Chrome Web Store Limited Use

The use of information received from Google APIs will adhere to the Chrome Web Store User Data
Policy, including the Limited Use requirements. UI Health's use of page data and user data is
limited to its single purpose: checking the page you choose and showing you a local report.

## Browser permissions

- `debugger`: Attaches Chrome DevTools Protocol to the temporary scan tab to capture console errors,
  HTTP status and headers, viewport emulation, page outline block geometry and finding marks (no
  text, selectors or URLs), local element screenshots, and request interception to abort writes
  during opt-in interactive probes. This permission is required at install, so Chrome's install
  dialog shows "Read and change all your data on all websites" (plus "Access the page debugger
  backend" and "Modify data you copy and paste"). CDP is required for runtime, layout and speed
  checks.
- `scripting`: Injects self-contained DOM, layout, readiness, and bundled `axe-core` checks plus
  the temporary highlight pulse.
- `clipboardWrite`: Copies fix prompts, reports, tickets, repro JSON, or images when you click a
  copy button.
- `sidePanel`: Displays UI Health's docked side-panel co-pilot beside the active page.
- `activeTab`: Reads the page you opened the popup or panel on, from that click alone.
- Optional host access (`<all_urls>`): Asks Chrome for the one site you start a check on, not at
  install. Host access for scripting and page reads is requested per site at check time. The
  install dialog still shows the all-sites warning because the required `debugger` permission
  causes it. A denied prompt starts no check; a revoked site stops the running check. The grant
  covers that site's scan and opt-in same-origin link checks. Opt-in CVE queries to `api.osv.dev`,
  `api.github.com`, `raw.githubusercontent.com` (Retire.js repository), and
  `services.nvd.nist.gov` are CORS requests from the extension page and need no host permission.

## Contact

Questions or privacy reports: [contact me](/contact/).
