# Pipeline corrective action log

Read before pipeline changes/monitoring or production grant reconciliation.
Repeated soak failure requires a root-cause code/schema/grant/config correction;
a restart alone is not a fix. Add evidence → cause → minimal correction → deployed
SHA (or configuration-only status) → measured result, then restart the read-only
soak. A clean baseline is not a completed extended observation window.

## 2027-01-01 — Separate Xcode and macOS releases in exportArchive requests

On `e250860`, demand `d728b99d` reached three partial publications
after independent review across 36 distinct spans. Exact replay stayed
partial. Each draft retained macOS 27.0.1 but omitted Xcode 27.3.
The upload matcher expected the operation immediately after the tool
release. Allow an intervening macOS release and keep the structured
host version separate, consistent with [Apple’s version table](https://developer.apple.com/xcode/system-requirements/).

The diagnosis identified a Rive export result as misrouted with no
search terms. Collecting every diagnostic part made that unrelated
result mandatory. Exclude it for versioned Xcode uploads only when
Rive is absent from the question and that diagnostic has no search.
Keep the diagnostic, explicit missing capabilities and review gates.
Other misrouted parts can describe genuine user requirements.

Both regressions failed on isolated PostgreSQL 16 before the fix.
All 117 focused tests and 13 pack tests then passed, along with
domain validation and Node 24 type checks. The original incident
still needs its distribution log and matching App Store Connect
delivery evidence. No manual requeue or revision changes.

The standard Node 24 script verified `e9969d3139d069e607a3cacd0e3822a397a3b180`
after 509 tests and 250 evaluations. Backup `deploy-20270101T120727Z-e9969d3`.
At 13:40:15 UTC both probes returned 200. All four services were
active with zero restarts. All eight enabled executors reported
within five seconds. Eight leases were live and none expired. Seven
demand AI jobs completed since pool startup. One startup catalog
report failed at 13:38:48 UTC without recurrence through 13:42 UTC.

At 13:42 UTC the new Luna draft had passed independent Luna High
review and publication. It required eight capabilities instead of
nine, with the Rive export removed. Exact read-only replay retained
Xcode 27.3 and macOS 27.0.1 separately and remained partial with one
covered capability. The question remains unresolved. Restarted the
read-only observation window at 13:42 UTC. Extended soak is pending.

## 2027-01-01 — Recognize “curl returns code 7” in HTTPS questions

On `e25c7c1`, demand `3b51795b` completed 27 drafts, independent
reviews and partial publications using 383 distinct span references.
The last three reviews still covered five of ten capabilities. Exact
replay stayed partial. MCP confirmed that evidence for macOS route
selection and independent origin availability was missing.

The error 7 filter recognized “curl error 7” but missed “curl returns
code 7”. This admitted unrelated reference entries for each new window.
The [curl manual](https://curl.se/docs/manpage.html) and
[libcurl error list](https://curl.se/libcurl/c/libcurl-errors.html)
identify code 7 as a connection failure. Use the existing HTTPS filter
for this wording and keep other numbered errors out of the unnumbered
fallback. Dedicated guides, evidence checks and retry bounds are unchanged.

The pack and PostgreSQL 16 regression both failed before correction.
Afterward all 12 pack tests and 115 focused tests passed, along with
pack validation and Node 24 type checks. A read-only comparison excluded
188 of 333 distinct URL, heading and excerpt combinations and retained
all three distinct published URL and quotation pairs. No demand was reset.

The standard Node 24 script verified `e250860d63a032f2ceabecca16e60dfc42d53eba`
after 506 tests and 250 evaluations. Backup `deploy-20270101T060854Z-e250860`.
The deployed selector matched the original question. Read-only replay
remained partial with five covered capabilities. Route selection and
origin availability still lack evidence. No full closure was observed.

One catalog report failed at startup. At 07:41:06 UTC both probes
returned 200, all four services were active with zero restarts and
all eight executor heartbeats were within four seconds. Seven leases
were valid and none expired. Twelve user AI runs and two background
runs completed, including three user fragment analyses. Restart
read-only observation at 07:41:06 UTC. Extended observation remains open.

## 2026-12-31 — Retain explicitly named Xcode upload versions

On `f03e11d`, the latest answer snapshots for `c53ebbf3`, `41da2939`,
`e1e2c8a1` and `3fc3bbdf` kept macOS 27.0.1 but omitted Xcode 27.3.
The same happened for Xcode 27.2 on `04930a2c`. All five questions
named the release. The legacy scope parser missed the upload tool and
its release, so complete review could skip the component evidence check.
[Apple's requirements](https://developer.apple.com/xcode/system-requirements)
distinguish the tool release from the host OS. User input alone cannot
establish compatibility.

Recognize a single explicit Xcode release leading an upload or distribution
question, including the observed macOS host prefix. Preserve explicit
fields, original questions and revisions. The corrected scope has a
different review key. The scheduler can reconsider linked excerpts under
that key. No manual requeue. Keep the unlabelled legacy version on the OS
for `aeebed6e`. Its three reviewed publications remain partial. MCP
confirmed that local Organizer logs and the Xcode release are missing.

Both the pack and PostgreSQL 16 regressions reproduced the omission.
After correction the independent review rejected the host version offered
as the Xcode release. All 114 focused tests and 12 technical pack tests
passed, along with pack validation and Node 24 type checks.

The standard deployment verified `e25c7c112241da28083603014f3897e68b54ee06`
with 505 tests, 250 evaluations and backup `deploy-20261231T120812Z-e25c7c1`.
One catalog report failed at startup. One invalid draft succeeded on
retry. At 13:42:42 UTC both probes returned 200, all four services were
active with zero restarts, and all eight executors reported within five
seconds. All eight leases were valid. Since pool startup, 24 user AI runs
and nine background runs had finished. Restart read-only observation
at 13:42:42 UTC. The short sample does not establish sustained recovery.

All five original replays separated macOS 27.0.1 from Xcode 27.2 or
27.3. Six Luna drafts reached independent Luna High review. Four
publications replayed as partial. Both reviews for `c53ebbf3` withheld
publication. Its related build-status result covered zero requested
capabilities. The next evidence windows for `c53ebbf3` and `04930a2c`
selected five and 14 further spans with no repeats within each corrected
scope. None of the five questions closed. Organizer remained partial
without an inferred Xcode release.

## 2026-12-31 — Select FlashArray boot media evidence during source reuse

On `0c3da57`, demand `efa51e09` still replayed as unknown. Of 32
fragments reused from FlashArray REST API 2.24 and 2.53, only one
contained a checked boot, module, erasure or reset term. The first 12
terms included “and” and “which” and missed “boot” and “sanitization”.
Duplicate reuse filled the remaining places with unrelated fragments,
then recorded the artifacts as tried. All 985 active revisions in the
initial sample lacked indexed device context. The [API reference](https://code.purestorage.com/swagger/redoc/fa2.24-api-reference.html)
does not establish [Purity//FA](https://www.purestorage.com/products/storage-software/purity/data-sheet.html)
6.1.14-log4shell-plus applicability or separate CT0 and CT1 erasure.
No revision, device association or attempt history was rewritten.

For FlashArray boot media questions involving reset or sanitization,
rank the requested operations and media first. Require a content match
when reusing fragments. Keep full new-source extraction, named features
and answer checks intact. Read-only ranking on 2.22, 2.24 and 2.53
put 27 of 27 fragments matching the comparison terms in the first 16
per document, up from four. A match alone does not prove coverage.

MCP also reported waiting for recovery with two active tasks after
`51c7e685` completed on retry at 23:57:22 UTC. Preserve the error code
but only use the generic waiting message without active tasks.
Both PostgreSQL 16 regressions failed before correction. Afterward all
98 focused tests, 17 network pack tests, pack validation and Node 24
type checks passed.

The standard deployment verified `f03e11d032511ed513fc002dd176f0e86f4a00ce`
with 503 tests, 250 evaluations and backup `deploy-20261231T001100Z-f03e11d`.
The catalog report failed once at 01:42:03 UTC. At 01:43:14 both probes
returned 200, all four services were active with zero restarts, all eight
executor heartbeats were within four seconds and eight user leases were
live with none expired. By 01:43:26 UTC, 15 user diagnoses and one
fragment analysis had finished. Restart read-only observation there.

The deployed selector matched 29 of 1,051 fragments including variants
outside the comparison terms. Eight tasks for `efa51e09` were queued.
No new evidence for that question was confirmed in this short check.
Exact replays of `efa51e09` and `4eb3357a` stayed unknown. Node.js and
Hugging Face stayed partial and `1294843d` stayed complete. Extended
observation remains open.

## 2026-12-30 — Preserve the subject of an unsupported upgrade

On `fa4e952` the FlashArray upgrade request `4d55d0ce` named Pure Storage
and Purity//FA 6.1.14 to 6.6.8. The MCP status showed active discovery.
Both the demand and its search target used Cisco, despite the diagnosis
identifying Pure Storage. The FortiGate request `a3718aee` had the same
problem. The cloudflared request stored Cisco, Docker and Ubuntu version
2026.8.2 in the answer scope. All three had initial status complete even
though the advisor returned unknown.

The unsupported branch always supplied Cisco. Intake only checked the
boolean unknown flag and treated every current version as an OS version.
Use the model to identify the observed product families and leave the
vendor unspecified without a match. Use the existing outcome classifier
and bind a recognized software upgrade to the component in the model
field before processing the host description. Keep both versions in the
question. No supported upgrade paths, source rules or historical rows
changed. Vendor checks used the [FlashArray product page](https://www.purestorage.com/products/flasharray-x.html),
[FortiOS guide](https://docs.fortinet.com/document/fortigate/7.6.6/administration-guide/954635/getting-started)
and [cloudflared downloads](https://developers.cloudflare.com/tunnel/downloads/).

All three PostgreSQL 16 regressions failed on the original vendor.
After correction the API role reused each demand ID, the search targets
matched the requested products, and cloudflared 2026.8.2 had no inferred
Ubuntu version. The 175 focused tests, technical pack tests and Node 24
type checks passed. The unknown responses still contain no procedure.

The standard deploy verified `2c72cbe64752ebf57c68e58fb170bc62cffabcd9`
at 19:42 UTC after 500 tests and 250 evaluations. Backup directory
`deploy-20261230T180642Z-2c72cbe`. Both probes returned 200 and all four
services were active with zero restarts. After one startup catalog error
all eight lanes reported within five seconds with eight live leases and
none expired. Eight user diagnoses finished by 19:43:21 UTC. Read-only
checks of the deployed advisor returned the expected three vendors,
unknown status and no procedure. Observation restarted at 19:43:21 UTC.

Three more requests arrived on the previous build during backup. They
used the short model FA-X70R3 with Purity//FA. The deployed advisor
returned an unspecified vendor when given those inputs. The regression
reproduced this gap. Match the short FA-X series code only together with
the [Purity FA family](https://www.purestorage.com/products/storage-software/purity/data-sheet.html).
The same model with an unrelated OS stays unspecified. Historical tasks
keep their original inputs and no new demands were submitted.

The fourth regression failed before the follow-up fix. All 176 focused
tests passed afterward. The standard deploy verified
`0c3da574e4b035cce02c8b2ee6feee4748533091` at 21:15 UTC with 501 tests,
250 evaluations and backup `deploy-20261230T194604Z-0c3da57`. A read-only
check of the deployed advisor on six saved examples identified the four
Pure Storage models, Fortinet and Cloudflare. All six stayed unknown
with no procedure. The technical scope kept 2026.8.2 on cloudflared
and left the Ubuntu version unset. This did not modify old demand keys.

One catalog report failed at startup at 21:15:35 UTC. At 21:16:37 UTC
both probes returned 200. All four services were active with zero
restarts, eight heartbeats were within five seconds and all eight leases
were valid and processing user work. One diagnosis and one fragment
analysis completed. No full original-question replay closed a demand.
Read-only observation restarted on December 30 at 21:16:37 UTC. This
short check does not establish sustained recovery.

## 2026-12-30 — Keep deployment checks out of user learning

On `2605d85`, the two local ONIE probes in `smoke-test.sh` matched
demands `51d80215` and `3e5335b2`. Since December 27 at 07:08 UTC they
accounted for seven diagnoses and 16 searches. Only one search recorded
new sources, reused fragments or reopened candidates. Both probes returned
complete answers at 01:25 UTC. The syslog diagnosis still found missing
platform and verification details, and its three searches ended at 02:00 UTC.

The checks used the ordinary MCP route. A successful lookup could reconcile
an existing demand or start another search for platform-specific evidence.
Mark the deployment requests and honor the marker only on direct loopback
with the local Host and no forwarding headers. Keep retrieval, assertions
and request logs. Skip automatic demand changes and mark those log entries
as checked so recovery cannot enqueue them later. Leave existing demands
and explicit user feedback intact.

Before the change the marked request returned a new demand ID. Afterward
the PostgreSQL 16 HTTP regression verified that an unknown probe stayed
unqueued through recovery and a known probe left a pending demand open.
Unmarked, remote and forwarded calls still triggered learning. All 50
focused tests, Node 24 type checks and shell syntax checks passed.

The standard Node 24 deploy verified `fa4e9520c884c28e7d2b9b7b349201aaf5f6bb68`
at 07:33 UTC after 497 tests and 250 evaluations. Backup directory
`deploy-20261230T060458Z-fa4e952`. At 07:29:38 UTC both ONIE probes
returned complete answers. Both journal entries had null demand IDs
and recovery timestamps. Counts stayed at 94 and 77 with zero new tasks
for the two prior demands. Neither status changed.

One catalog report failed at pool startup at 07:33:36 UTC. At 07:34:40
UTC both health probes returned 200 and all four services were active
with zero restarts. All eight executor heartbeats were within three
seconds, with seven valid leases and none expired. Thirteen user tasks
completed (seven deep reviews, four verifications and two fragment
analyses). No complete user replay closed a question in this interval.
Read-only observation restarted at 07:34:40 UTC on December 30.
The extended observation window is still open.

## 2026-12-29 — Match gap reports to the original network question

On `14c9bad`, three FlashArray questions generated six demands and six
completed diagnoses. Each feedback report started a second demand for the
same question, device and version. The pair `0dd6b6ea` and `49b90efb`
completed 17 and 11 searches respectively. All six replays were unknown.
The MCP status for `4f97e865` confirmed exhausted discovery and no live work.

Feedback resolved the request but dropped both software family fields
before computing the key. It also omitted explicit runtime mode and shell
from resolution. Use the public query's context projection and pass those
inputs through the resolver. The existing key still distinguishes versions.
A read-only comparison confirmed that retaining the two family fields
matched all three pairs after excluding answer and feedback metadata.
No existing records were merged, retried or marked complete.

Two PostgreSQL 16 regressions returned different IDs before the change.
With the fix, the API role retained the reason and revision references
with one active diagnosis for each pair. Changing the version produced
a distinct demand. All 84 focused integration tests, 58 unit tests and
Node 24 type checks passed.

The standard deploy of `2605d8539c2d282e690550967ba5eb1eb9d13748` finished
on 2026-12-30 at 01:28:58 UTC after 496 tests and 250 evaluations.
At 01:29:52 UTC both probes returned 200, all four services were active
with zero restarts and all eight enabled lanes held live leases. None
had expired. The oldest heartbeat was five seconds old. Seven AI runs
finished in 54 seconds, including two user diagnoses and five background
discoveries. One catalog report failed at startup at 01:28:56 UTC.

The deployed resolver produced matching context fields for all three
pairs using the original logged inputs in read-only mode. The questions
matched exactly and remain unknown. This check did not exercise a new
live feedback submission. Read-only observation restarted at 01:29:52 UTC.
This is an initial check, not a completed extended soak.

## 2026-12-29 — Keep bridge telemetry off the request path and narrow urgent verification

On `675414a`, claims returned HTTP 500 and two result reports failed around
05:51:31 and 05:54:10 UTC. All seven unhandled researcher timeouts pointed
to the shared bridge heartbeat before tool dispatch. PostgreSQL showed one
heartbeat waiting for WAL sync and three more waiting on its transaction.
The bridge awaited the same row on every authenticated call. Allow one
write in flight per bridge, log failures and allow the next authenticated
call to report again. Executor heartbeats and task transactions are unchanged.

PostgreSQL also cancelled urgent source selection at 05:54:41 and 05:55:35.
With no pending verification candidates, the read-only plan hashed about
2.38 million task origins, read 204,972 blocks for that scan and wrote
14,848 temporary blocks. Looking up the unique origin by primary key per
candidate skipped the history scan. Both queries returned no rows in this
sample, in 2,282 ms before and 59 ms after the change. Eligibility, priority,
deduplication and capacity are unchanged. The scan does not explain every
storage delay. Two technical scheduling timeouts also occurred during the
stalls. No source was ready without work at the initial snapshot.

Before the fixes the concurrent bridge test issued two writes and the
verification plan guard failed. Afterward 94 focused tests and 44 PostgreSQL
16 integration tests passed, including urgent work, operator capacity and
the bridge coordinator. Node 24 type checks passed.

The standard Node 24 script verified `14c9bad1ad01a90693c06c8d157d01756216f2a9`
at 07:29:32 UTC after 494 tests and 250 evaluations passed. Backup directory
was `deploy-20261229T060019Z-14c9bad`. Both probes returned 200. All four
services were active with zero restarts. One startup catalog report failed.
At 07:30:29 UTC all eight executors were fresh at capacity eight, with
eight valid leases and none expired. Five AI runs completed in 57 seconds.
By 07:30:42 UTC the bridge heartbeat was 0.65 seconds old and no further
bridge or scheduler timeouts appeared since deployment verification.

User work completed two searches and two acquisitions, one conversion and
one chunking task. The two complete replays in the 30-minute aggregate
predated deployment verification. The Chrome, Node.js and Hugging Face
samples remained partial. Read-only observation restarted at 07:30:42 UTC.
This short check cannot establish sustained behavior under storage pressure.

## 2026-12-28 — Separate Chrome from macOS versions and scope refusal evidence

On `43a6790`, all three drafts for `9fcab9a9` inherited the legacy value
`version=Chrome` as the macOS version. A mention of curl selected it as
the primary component. For macOS questions naming Chrome with that browser
label in the legacy version field, use the browser as the component and
leave versions unset unless supplied explicitly. Explicit components still
take precedence. The corrected scope uses a different question key.
Existing reviews and evidence records remain in their original scope.

Demand `0011561d` asked about HTTPS connection refusals without naming curl.
It bypassed the error index filter. Twenty independent reviews and partial
publications used 271 distinct spans. The last three windows added only
libcurl URL and header API errors. Exact replay still covered one capability.
MCP confirmed both demands had exhausted discovery. A case-specific diagnosis
needs matching browser, command and server observations with timestamps.

Apply the existing libcurl error index filter to HTTPS connection refusals
as well. Keep library API, unrelated protocol and numbered curl error
exceptions. A read-only comparison excluded 112 of 271 distinct entries
and preserved all three cited URL and quotation pairs and the connection
failure entry. No ledger edits or manual retries were made.

The pack regression reproduced the misplaced version and PostgreSQL 16
returned 16 URL parser entries before the change. Afterward 11 pack tests,
63 unit tests, 82 integration tests, domain validation and Node 24 type
checks passed.

The standard Node 24 script verified `675414a4d11b607b67bd778fce221dfab2cd8f96`
on December 29 at 01:22:08 UTC after 492 tests and 250 evaluations passed.
Backup directory was `deploy-20261228T235208Z-675414a`. Both probes returned
200. All four services were active with zero restarts. After one startup
catalog report failure, all eight heartbeats were fresh, eight leases were
valid and none expired at 01:23:10 UTC. Five AI runs completed in 62 seconds.
Read-only observation restarted at that snapshot. Extended observation remains open.

The deployed filter matched `0011561d`. Its replay remained partial with
one covered capability. For `9fcab9a9`, the scheduler selected 16 distinct
spans under the corrected Chrome scope with both versions unset. A separate
review and publication completed at 01:23:58 UTC. Exact replay covered
three capabilities but remained partial. The sources still lacked a matched
comparison of Chrome, curl and Node requests to the same URL.

## 2026-12-28 — Filter libcurl errors for HTTPS reachability checks

On `3f515b3`, macOS demand `20f1de04` exhausted ten searches and 21 drafts
with 264 distinct spans. Nineteen partial publications between 01:50 and
03:04 UTC left the exact replay partial. The last seven windows repeated
Cloudflare edge and origin information without a curl procedure. The repeat
check and MCP status confirmed no pending work or missing private context.

The question specified no curl exit code, so the error 7 rule did not apply.
The libcurl error index supplied 147 entries, including URL parser, header,
multi interface and file transfer errors. The final two new spans were both
header API errors. For unnumbered curl HTTPS reachability checks, select
relevant connection, HTTP and TLS codes from that index before ranking.
Other references, review, publication gates and retry bounds stay unchanged.

The PostgreSQL 16 regression initially returned 16 URL parser errors instead
of connection, timeout and certificate evidence. All 80 focused integration
tests and ten pack tests then passed, along with domain validation and Node 24
type checks. Applying the filter read-only to the stored windows excluded
112 of 264 distinct URL, heading and text combinations. All 12 distinct
published URL and quotation pairs remained available. No demand was reset.

The Node 24 deployment script verified `43a6790e16e52577349b6b322a27fe7a12c59d58`
at 07:20:14 UTC after 489 tests and 250 evaluations passed. Backup directory
was `deploy-20261228T054912Z-43a6790`. Health and readiness returned 200.
All four services were active with zero restarts. After a single startup
catalog report failure, all eight executors reported within seven seconds
of the 07:21:05 UTC snapshot. Seven leases were valid and none had expired.
One demand diagnosis and two source searches completed after deployment.
The deployed filter matched the original question. Its exact read-only
replay still covered one capability and remained partial with discovery
exhausted. No new complete publication was observed in this interval.
The read-only observation window restarted at 07:21:05 UTC. Extended
observation remains open.

## 2026-12-27 — Skip unrelated curl reference entries for HTTPS error 7

On `1b100bb`, demand `12c1ff96` went through 33 drafts, separate reviews
and partial publications from 02:51 to 03:50 UTC. All 463 new span references
were distinct. From the eighth window onward, the answers repeated the
connection error definition and TLS guidance. The exact replay remained
partial. MCP confirmed missing macOS evidence and incident observations.

The scheduler accepted every unused entry in three broad curl references,
including mail protocols, URL API errors and byte counters. For HTTPS
questions about curl error 7, filter those references by section and excerpt
before ranking. Keep dedicated guides, source checks and retry limits intact.
No prior answer or demand was reset.

Four PostgreSQL 16 regressions failed before the change. Afterward all
79 focused integration tests, nine pack tests, domain validation and Node 24
type checks passed. A read-only comparison on the stored drafts excluded
251 of 413 distinct URL, heading and text combinations and retained all
three distinct cited URL and excerpt pairs. This does not establish a
complete answer or measure future publication counts.

The standard Node 24 script deployed `3f515b3e80457aaa612c3d1ce7aa5ee46affdb42`
after 487 tests and 250 evaluations passed. Backup directory was
`deploy-20261227T054345Z-3f515b3`. Production smokes passed. Health and
readiness returned 200. All four services were active with zero restarts.
After one startup catalog report failure the pool recovered automatically.
Seven AI runs completed between 07:14:19 and 07:14:46 UTC. Two demands
advanced from diagnosis to discovery. No new full answer was confirmed.
The deployed filter matched the original question and its exact read-only
replay stayed partial with three covered capabilities and 33 windows.

Read-only observation restarted at 07:14:46 UTC on December 27 with eight
fresh executor heartbeats, seven valid leases and none expired. Longer
observation is still needed to assess new requests.

## 2026-12-23 — Reduce repeated fragment analysis batches

On `7e96e27`, 19 background analysis tasks exhausted their fragments in
15 minutes. The confirmation showed 25 such tasks in 20 minutes, all on
S3100 source `0921bc10`. In a 30-minute sample, 145 completed analyses
requeued all 16 fragments without a candidate. Those tasks used only 71
distinct fragment arrays. Fragments `0475f13e`, `0747a549` and `034ee6c1`
each received ten passes in batches of 16 with unchanged text and zero
candidates in those batches. Several continuations cited a page break.

The coordinator promised smaller follow-ups but the scheduler applied
the original byte and count limits on every pass. Use the existing attempt
count for continuation and targeted retry fragments to halve the batch
on successive passes down to one. Keep the strictest included fragment's
limit and the existing relevance order. Tell the extractor that a retry
sees the same text and to extract supported facts before a page break.
Fresh work, operator capacity, evidence, prior keys and retry budgets
remain unchanged. No failed history was reset.

Before the fix, PostgreSQL 16 returned 16 fragments in all three retry
cases instead of 8, 4 and 1. The fresh control retained 16. All 139 focused
tests passed after the fix, including mixed batches and both exhaustion
cases. Node 24 type checks passed.

The standard Node 24 deployment of `1b100bbcfb50ae2ca7996fc7ac6533215e73e53c`
passed 482 tests, 250 evaluations and production smokes. Backup directory
was `deploy-20261223T174300Z-1b100bb`. Health and readiness returned 200.
All four services were active with zero restarts. After one startup catalog
report error, all eight executors had fresh heartbeats. From 19:10:59 to
19:12:57 UTC, 16 AI runs completed, including work on one user discovery.
No full replay closed a user request. The first two completed retries
under the new scheduler had four and five prior attempts. Each received
one fragment, created one candidate and requeued none. Three fragments
already at ten attempts failed before claim as intended.

Read-only observation restarted at 19:13:06 UTC on December 23 with eight
valid leases and none expired. The sample is too short to establish a
change in the long-term exhaustion rate.

## 2026-12-22 — Record the original question replay after technical review

On `30b1b1c`, two read-only checks of `1856c3d7` and `e57baed4` returned
partial while both demands recorded unknown. Their active partial revisions
survived later unsuccessful reviews. The first still covered one requested
capability. The second provided a supporting step with no complete capability.
Both questions remain open.

The gap writer copied the latest reviewer verdict into the demand and
diagnostic replay fields. Replay the retained question and context against
active knowledge after a rejected review and reuse the actual replay on
partial publication. Keep the window verdict and specific missing context
separate. Only an approved complete publication with a complete replay can
close a demand. This change does not rewrite prior rows.

The PostgreSQL 16 regression reproduced both incorrect fields. The researcher
role also needed read access to the pack identity, versions, enabled flag and
active release sequence for the lookup. With column grants the later unknown
review kept the exact partial replay and the private log request. All 109
focused tests and Node 24 type checks passed.

The standard Node 24 deployment of `7e96e27b168a2986881593be60d99f5c8fd63977`
passed 478 tests, 250 evaluations and production smokes. Backup directory
was `deploy-20261222T233507Z-7e96e27`. The researcher role replayed both
requests as partial and the complete control with four capabilities. Both
historical demand rows still record unknown pending a fresh review.

Read-only observation restarted on December 23 at 01:04:03 UTC. Both
probes returned 200 and all four services were active with zero restarts.
After a single startup catalog report failure, all eight heartbeats were
fresh with seven valid leases and none expired. Since 01:02:57 UTC, 15 AI
runs completed and one artifact failed validation. User work completed
two diagnoses, two discoveries and one fragment analysis. No new technical
review or full closure occurred in this short sample. Extended observation
remains open.

## 2026-12-22 — Keep discovery exhaustion while reviewing local evidence

On `34df692`, CDWipe demand `3aa26fa3` had 96 completed discoveries for
request count two. Of these, 82 added no source, reused no fragment and
reopened no candidate. The longest consecutive sequence was 32 misses
between 01:00:19 and 01:16:20 UTC. All 64 distinct evidence windows reached
review with zero covered capabilities. The reviewers needed private NVMe
compatibility records. Public searches repeatedly found the excluded Pyrite
specification. The request remained unknown.

Queuing local technical evidence cleared discovery exhaustion, and an
incomplete review overwrote it again. Preserve both search and lease
exhaustion through local drafts and incomplete results. Keep private-only
context holds, successful closure and repeat intake precedence. Report
ongoing local review while external search is exhausted.

Both PostgreSQL 16 regressions reproduced the cleared reason before the
change. Afterward another local window advanced without a new search,
private evidence requirements remained visible and a real repeat queued
one search. All 88 focused tests and Node 24 type checks passed.

The standard Node 24 deployment of `30b1b1c607e83d10cbd12a1c7ad8589ba76c814c`
passed 478 tests, 250 evaluations and production smokes. The backup directory
was `deploy-20261222T052535Z-30b1b1c`. Health and readiness returned 200.
All four services were active without restarts. At 06:55:24 UTC all eight
executors had fresh heartbeats with five valid leases and none expired.
From 06:54:20 to 06:55:24 UTC, 12 AI runs completed. Thirteen background
fragment tasks completed and two exhausted their retries. No user question
closed in that interval.

Exact CDWipe replay remained unknown. MCP reported `DISCOVERY_EXHAUSTED`,
no queued or active work and missing private compatibility records for
the specific NVMe model. No new CDWipe discovery or draft appeared. The
control without an OS stayed complete. Graph, Node.js and Hugging Face
replays stayed partial. Read-only observation restarted at 06:55:24 UTC
on December 22. This short sample does not establish long-term stability.

## 2026-12-21 — Match technical replays without an operating system

On `3e815d6`, 26 technical drafts used 231 distinct spans since 17:21 UTC.
All 15 publications were partial. Replaying the logged inputs for Graph
questions `976d2c76` and `c043625f` returned no reviewed coverage. On the
previously completed `1294843d`, removing only the storage slug from the
retained context reproduced partial with zero covered capabilities.

Migration 049 supplies the routing slug `technical` when the OS is absent.
The draft and internal replay treated that slug as an OS, while the client
replay hashed the request without it. Keep the placeholder only in the
historical question key so existing reviews and consumed spans still match.
Exclude it from OS applicability. The logged `2d7e4a06` product/version
pair also lost Microsoft Graph and put v1.0 in the OS field. When that
product is supplied without an OS or component, bind its version to Graph.
Keep explicit version fields and legacy OS scopes intact. No ledger or
revision was rewritten.

Before the fix, the pack test misplaced the API version and the PostgreSQL
test failed client replay after successful internal publication. All 86
focused tests, domain validation and Node 24 type checks passed after the
fix. Read-only replay recovered four covered capabilities on `1294843d`
with the same revision. All three Graph questions remained partial.

The standard Node 24 deployment of `34df692a98803b789cd55528cac3fc2ef0b2ea67`
passed 476 tests, 250 evaluations and production smokes. Backup directory
was `deploy-20261221T232731Z-34df692`. The retained no-OS replay returned
complete on the existing revision. The two explicit OS-version inputs
recovered four and two covered capabilities. The product input returned
Graph component version v1.0 with no exact review in that corrected scope.
All three remained partial, as did Intel AMT, Node.js and Hugging Face.

At 00:56:03 UTC on December 22 both probes returned 200 and all four services
were active with zero restarts. Eight heartbeats were fresh, eight leases
valid and none expired. Since 00:55 UTC 13 AI runs completed and one
artifact was rejected. A pre-deploy CDWipe draft and separate Luna High
review completed without publication due to missing private NVMe compatibility
records. No new complete closure was observed. Restart read-only observation
at 00:56:03 UTC. This short window does not establish long-term stability.

## 2026-12-21 — Index active source counters across all candidate states

On `90b299a`, getActiveSources timed out twice at 02:59 UTC. The same
read-only query exceeded 13 seconds at 05:19 UTC. The API allows 10 seconds.
The plan scanned an estimated 1.47 million knowledge_candidates rows per
active source across eight slots. Existing indexes on pipeline_task_id
only cover selected states. The total needs every state, including rejected.

Migration 061 indexes pipeline_task_id for all candidates. It preserves
the query, counters, timeout and operator settings. With 10,000 candidates
across 50 origins on PostgreSQL 16, the admin regression detected the
sequential scan before migration. After migration it read the selected
origin without scanning unrelated history and counted 200 total and 160
verified or published. The worker publication regression and type check passed.

The standard Node 24 deployment of `3e815d6e8baff8fe61708eced11d2a3b9cef5242`
passed 474 tests, 250 evaluations and production smokes. Backup directory
was `deploy-20261221T052226Z-3e815d6`. The admin query used the new index
and completed in 184 ms. The active sources endpoint returned HTTP 200 in
188 ms. Health and readiness returned 200, with all four services active
and zero restarts.

At 06:49:41 UTC all eight executors had fresh heartbeats, six leases were
valid and none had expired. Since 06:48:40 UTC one user discovery and seven
background fragment analyses completed. No full replay closed a question
in that interval. Exact Intel AMT, Node.js and Hugging Face replays remained
partial. Restart read-only observation at 06:49:41 UTC on December 21.
This sample does not establish long-term stability.

## 2026-12-19 — Release failed discovery tasks from user questions

At 17:07 UTC on `386fd8b`, both Intel AMT demands had no new discovery
or draft since 11:09 UTC. No exact replay closed a question in that window.
Six demands still reported discovering despite having no live tasks.
Four network and two technical requests referenced their own failed search
after five expired leases. The last failures dated from August 26 through
November 15. Four replays were unknown and two were partial.

Expiry failed the task outside the normal submission path. Reconciliation
released the coverage target but left the demand attached to the failed
task and ineligible for scheduling. Release that link only for the failed
discovery owner when there is no live replacement. Report unresolved with
DISCOVERY_LEASE_EXHAUSTED. Preserve the original replay and attempts,
allow local reuse of newer evidence and let repeat intake clear exhaustion.

The PostgreSQL 16 regression reproduced discovering after the fifth expiry.
The fix kept the fourth attempt queued, preserved a live replacement and
returned the reason under the API role. A real repeat obtained a new task
without resetting the old one. All 77 focused recovery and learning tests
and Node 24 type checks passed.

The standard Node 24 deployment of `90b299abd28be1627144c30718d7841dc356dd63`
passed 474 tests, 250 evaluations and production smokes. Backup directory
was `deploy-20261219T171318Z-90b299a`. Both probes returned 200 and all
four services were active with zero restarts. At 18:38:10 UTC all eight
heartbeats were fresh, seven leases were valid and none had expired.
Eight demand diagnoses and three demand verifications completed since
18:37:10 UTC. No complete replay closed a question in this sample.

All six demands were unresolved with the lease failure recorded. Each kept
its failed five-attempt task, had no new discovery and retained its replay
status. MCP confirmed the failure reason on `8c8aeda4` and the specific
missing IPSW evidence on `1181f7b4`. Exact Intel AMT, Node.js and Hugging
Face replays remained partial. Restart read-only observation at 18:38:10 UTC
on December 19. This short sample does not establish long-term behavior.

## 2026-12-19 — Filter unrelated Linux ABI excerpts for Intel AMT questions

At 05:08 UTC on `feec64f`, no complete replay had closed a demand since
23:09 UTC. Two Intel AMT questions (`f0f87a25` and `fbd56af1`) had 479
new discovery tasks and 162 partial publications. The first question had
unchanged coverage across 101 publications. The second had 88 unknown
reviews. One review explicitly reported unrelated sysfs interfaces.

The scheduler ranked whole fragments but accepted every unseen span of
linked kernel ABI indexes. Even unrelated spans cleared discovery exhaustion
when queued. For explicit Intel AMT, MEI or PTHI requests, check the span
and section heading in those indexes before ranking. Include firmware
attributes and BIOS reset terms when requested. Dedicated guides, other
questions, evidence offsets, review and exact replay remain unchanged.

Before the change the PostgreSQL regression cleared DISCOVERY_EXHAUSTED
on USB counters alone. Afterward it preserved exhaustion and selected a
new MEI span at offset 4096 and a matching firmware section. All 68 focused
integration tests, seven pack tests, pack validation and Node 24 type checks
passed. A read-only comparison of the two demands through 05:08:39 UTC
matched 72 of 3,830 ABI excerpts linked by evidence ID. It retained all
observed citations and excluded every new excerpt in 189 of 256 windows.
Neither demand had another eligible span in the read-only scheduler probe.

The standard Node 24 deployment of `386fd8b7a516ed52b4ab24abf786c17f59177ff4`
passed 473 tests, 250 evaluations and production smokes. Backup directory
was `deploy-20261219T051806Z-386fd8b`. At 06:45:34 UTC both probes returned
200, all four services were active with zero restarts, all eight executors
had fresh heartbeats and two leases were valid with none expired. Since
06:42:30 UTC 111 AI runs completed, including diagnosis, discovery, analysis,
technical drafting and review. No complete replay closed a question.

After the switch, nine newly eligible Linux 7.0 ABI spans reached Luna
for `fbd56af1`. A separate Luna High run found insufficient diagnostic
evidence and declined publication. Both requests returned to discovery
exhaustion with no more eligible spans in the read-only probe. Exact
replays still returned the earlier partial answers. Host hardware, firmware
and driver observations remain missing. Node.js and Hugging Face also
replayed as partial. Restart read-only observation at 06:45:34 UTC on
December 19. This short sample does not establish long-term behavior.

## 2026-12-17 — Require evidence for named script editor operators

At 16:59 UTC on `f1f3e73`, 933 fragment analyses had completed since
12:26:11 without another claim timeout. Three complete replays closed
questions. There were 98 technical evidence windows and 96 partial
publications. Node.js and Hugging Face still needed incident evidence.

Demand `136061fa` asked whether a WipeGo NET Script Editor DSL operator
had been replaced. Its diagnosis required the editor's operator registry
and version history. Eight searches yielded no new evidence, yet catalog
reuse selected eight Cisco manuals. None of the 658 fragments mentioned
WipeGo or either operator. Device command manuals matched generic words
such as "legacy" and "operator". Duplicate URL reuse ranked fragments
without requiring a match.

For explicit DSL operator identifiers with underscores, match a whole
identifier during catalog and duplicate reuse. Require both names for
an answer claiming coverage of a replacement question. After discovery
is exhausted, request the editor version and a redacted registry or
migration notes. Keep the question unresolved and allow fresh matching
evidence. No existing leases, source ownership or revisions were rewritten.

Before the fix the PostgreSQL fixture claimed an unrelated fragment.
Afterward it rejected that catalog and duplicate match, reported missing
context under the API role and reused only the matching fragment when
it appeared. A read-only probe matched zero of the 658 fragments.
All 109 focused tests, network pack validation and Node 24 type checks passed.

The standard Node 24 deployment of `feec64f5eb7c63e72b025102d67315c796fb7157`
passed 471 tests, 250 evaluations and production smokes. Backup
`deploy-20261217T170546Z-feec64f` contained an 18,443,249,050-byte dump.
At 18:31:38 UTC both probes returned 200, all four units were active
with zero restarts, all eight heartbeats were fresh at capacity eight,
and four leases were valid with none expired. Since 18:29:30 UTC 43
AI runs completed, including diagnosis, discovery, fragment analysis
and technical review. No complete replay closed a question in this sample.
The original editor query replay returned unknown with zero answers.
MCP learning status reported unresolved, requested the editor version
and registry or migration notes, and had no active or queued tasks.
No new source reuse occurred for this request. Exact Node.js and Hugging
Face replays remained partial. Restart read-only observation at 18:31:38
UTC on December 17. This short check does not establish long-term behavior.

## 2026-12-17 — Use the reservation index when claiming fragment work

At 10:57 UTC on `69e578d`, all eight executors were fresh with no
expired leases. Since 06:33:39 UTC four requests closed with complete
replays. There were 145 technical evidence windows and 132 partial
publications. Exact read-only Node.js and Hugging Face replays remained
partial and required timestamped incident details. The two sampled
network questions with another search had intervening fragment work.

There were 21 researcher query timeouts at the AI capacity lock in
18 distinct seconds and one separate partial replay write timeout.
Fragment tasks overlapped 16 of the 18 preceding ten-second intervals.
Two live samples showed the task selection query holding the capacity
lock with four claims waiting. The planner hashed all exhausted fragment
reservations by scanning 1.54 million rows, including unreserved history.
An isolated scan read 192,938 blocks. Requiring a non-null reservation
explicitly made the existing partial index usable. A read-only comparison
of the selection query, without row locks or parallel workers and with
running tasks included to exercise the fragment check, took 1,783 ms
before and 44 ms after. This establishes the scan cost but cannot account
for every historical timeout.

Keep the task ID equality, ten-attempt exclusion and transactional claim
unchanged. The new predicate regression failed before the fix. All 19
contract tests, both PostgreSQL continuation exhaustion cases and Node 24
type checks passed afterward.

The standard Node 24 deployment of `f1f3e73e3fb4f48122c5f3649bccf3d685b93ca4`
passed 469 tests, 250 evaluations and production smokes. Backup
`deploy-20261217T110241Z-f1f3e73` contained an 18,400,367,132-byte dump.
At 12:25 UTC the read-only selection query with queued fragment work
used `source_fragments_reservation_idx` and finished in 32 ms.
At 12:26:11 UTC both probes returned 200, the four services were active
with zero restarts, all eight heartbeats were fresh at capacity eight
and two leases were valid with none expired. Since 12:24:40 UTC 22 AI
runs completed, including two fragment analyses. No claim timeout was
logged in that short interval. Two technical publications were partial,
no complete replay closed a request and both exact sample replays still
needed incident evidence. Restart read-only observation at 12:26:11 UTC
on December 17. Check claim timeouts under sustained fragment work before
drawing conclusions about their frequency.

## 2026-12-17 — Keep unrelated target updates from restarting exhausted searches

At 04:53 UTC on `e3275f0`, all five waiting sample sources had finished
processing. One ready source remained without work, down from 70.
Since 00:24 UTC three network questions closed with complete replays.
There were 120 technical evidence windows and 104 partial publications.
Read-only repeats of the original Node.js and Hugging Face questions
still returned partial answers and needed timestamped incident evidence.

Of 193 discovery completions in the last 30 minutes, 164 demand searches
added no sources, fragments or candidates. Since 00:24 UTC, 47 network
requests on two shared targets had four to seven empty searches each
with unchanged demand counts and no source reuse. Linux conntrack demand
`81bad55e` finished its seventh empty search at 04:44:05. At 04:46:11
an email troubleshooting source for another open demand finished on
target `99870e9a`. The scheduler queued another search at the same time.

A newer target completion allowed a local evidence check. When that
check found nothing reusable, the scheduler fell through to external
discovery and cleared exhaustion. Process fresh requests first. Keep
exhausted requests eligible for local reuse only and advance the evidence
cutoff after an empty check. Retain the cutoff if matching rows were
locked. A repeated request or feedback can still restart discovery.

Before the fix an unrelated source triggered a fourth search in PostgreSQL.
Afterward two refills preserved exhaustion and a real repeat reopened
discovery. The matching-source control still started processing. All
65 focused tests and Node 24 type checks passed.

The standard Node 24 deployment of `69e578d41e8334f5f17ea034a1ab1bb011086e89`
passed 468 tests, 250 evaluations and production smokes. Backup
`deploy-20261217T050051Z-69e578d` contained an 18,352,275,426-byte dump.
At 06:33:26 UTC both probes returned 200 and all four services were
active with zero restarts. Eight heartbeats were fresh at capacity eight,
with six valid leases and none expired. After startup 176 AI runs
completed, four artifacts were rejected, five continuation tasks reached
their retry limit and one read timed out. The five sampled requests
finished their pre-deploy searches and stayed unresolved without another
discovery task. For `1ac87d8b` the evidence cutoff advanced at 06:32:57
after the last search at 04:06:08 with no new discovery. All 14 technical
publications were partial and no complete replay closed a request.
Exact Node.js and Hugging Face replays still needed incident evidence.
Restart read-only observation at 2026-12-17 06:33:39 UTC. This is a short
acceptance sample. Check for recurrence on later shared target updates.

## 2026-12-16 — Remember every reused artifact for each demand and source

At 22:54 UTC on `d51d527` all eight executors were fresh. Six hours
produced 196 technical evidence windows, 117 partial publications and
no complete original-question replay. The same five sampled sources
from 16:51 still had no new analysis. The queue held 70 sources with
ready fragments and no live work, up from 24. In a two-hour sample,
fragment `39c6c948` for demand `72b2a746` appeared in 175 tasks under one
run and hash, exhausted its ten attempts 14 times and yielded no candidates.

Source `6bfaf730` has two artifact hashes and `1e7455c5` has four.
Duplicate reuse stored only the first selected hash per demand and
source. Replacing it made earlier versions eligible again and reset
their fragment attempts. Migration 060 keeps the existing hash and key.
The scheduler and duplicate submission now exclude every previously
selected artifact for this demand. A batch records all selected hashes.
Previously overwritten history cannot be inferred safely, so a version
missing from the ledger may receive one more bounded pass.

Before the fix the PostgreSQL regression selected two old versions along
with the newly added one. After the fix only the new version qualified,
then none did. All 64 focused integration tests and the Node 24 TypeScript
check passed.

The standard Node 24 deployment of `e3275f010da31eb7bdddb4a83d963e3dec2841fd`
passed 467 tests, 250 evaluations and production smokes. Backup
`deploy-20261216T230016Z-e3275f0` contained an 18,309,691,723-byte dump.
Migration 060 was applied. At 00:23:24 UTC on December 17 both probes
returned 200. All four units were active with zero restarts, eight of
eight executors had fresh heartbeats and six leases were valid with none
expired. Two researcher reads timed out at startup. Since 00:20:48 UTC
39 AI runs completed, including analysis and independent technical review.
Five continuation tasks reached the existing retry limit by 00:23:43.
Sources `6bfaf730`, `e0264288` and `1e7455c5` retained all two, four and
four artifact hashes respectively. Fragment `39c6c948` remained failed
at ten attempts after reuse of its sibling. No complete replay closed
a question in this short check. The Node.js and Hugging Face replays
before deployment were partial and needed time-correlated incident logs.
Restart read-only observation at 2026-12-17 00:24:00 UTC to check for
recurrence and progress on waiting sources. Extended observation remains open.

## 2026-12-16 — Preserve exhausted reviews when reusing unchanged evidence

At 04:54 UTC on `8ac6464` all eight executors were fresh, with no expired
leases. No original question closed in six hours. There were 40 technical
evidence windows and 30 partial publications. The two exact technical
replays still needed incident context. In a 30-minute confirmation sample
431 deep reviews for demand `c5695e8f` rejected 1,724 candidates and verified
none. All 100 sampled medium-pass rechecks had two attempts, a matching
fragment hash, no command or procedure and a Domain Pack rejection. Some
had over 90 prior rejections. Seven partial replay write timeouts also
recurred while all 218 recent candidate publications completed. These
timeouts remain a separate observation.

Duplicate source reuse reset every rejected candidate to zero attempts
for each new demand. The network pack requires a command or procedure
regardless of the question. Preserve the rejection after both passes
when this requirement still fails and the primary evidence hash matches.
Continue reanalyzing the fragment, allow changed evidence and other
eligible candidates, and pass the precise pack validation finding to the
reviewer. Existing work and immutable records are untouched.

Before the change the PostgreSQL fixture reopened the exhausted candidate.
Afterward it kept the prior finding and reused the fragment with the four
eligible controls. All 117 focused tests and Node 24 type checks passed.

The standard Node 24 deploy of `d51d527eee26114d428d39b24481a8d5da59e038`
passed 466 tests, 250 evaluations and production smokes. Backup
`deploy-20261216T050018Z-d51d527` contained an 18,165,838,082-byte dump.
At 06:23:37 UTC both probes returned 200. All four units were active with
zero restarts, all eight heartbeats were fresh at capacity eight and seven
leases were valid with none expired. One catalog report and one claim
timed out or failed during startup. By 06:23:57 UTC 25 AI runs had completed
with no failures, including demand diagnosis, analysis and verification.
Source `f088a98b` reused 32 fragments and reopened zero candidates. The
sample had no matching exhausted records, so the production effect on
repeated rejections still needs observation. Exact Node.js and Hugging Face
replays remained partial and required incident details. Restart read-only
observation at 2026-12-16 06:23:57 UTC. This is a short acceptance check.

## 2026-12-15 — Bound empty discovery retries for each user request

At 10:53 UTC on `3b93dbd`, 2,833 searches in six hours yielded 1,021
questions with repeated searches and no inserted source, reused fragment
or reopened candidate. No complete replay closed a question. There were
143 partial technical publications. Exact Node.js and Hugging Face replays
remained partial with concrete missing incident evidence. The follow-up
found 1,386 demands with six consecutive misses over seven days, including
149 with no URLs or preflight rejections and 322 with only rejected URLs.
All 219 recent candidate publications completed. Four subsequent partial
replay updates timed out. The cause of those write delays remains unproven.

Discovery marked a shared topic exhausted after three searches, but each
individual request became eligible again after 15 or 30 minutes. Scheduling
intentionally ignores shared exhaustion so one question cannot block another.
Record the demand count on new discovery tasks and apply the existing three
attempt rule to consecutive misses for the same request. Leave it unresolved
with `DISCOVERY_EXHAUSTED`. A repeated request or feedback resets eligibility.
A newer completed target source can trigger network reuse. Technical synthesis
still checks unseen linked spans independently. Pre-deployment tasks lack a
request count and do not consume the new sequence.

Two regressions reproduced an unwanted fourth search. All 62 focused tests
passed with Node 24 and PostgreSQL 16, including an in-flight repeat, evidence
progress and preservation of CONTEXT_REQUIRED. A read-only unindexed target
probe hit the ten-second statement timeout. Migration 059 supports an ordered
lookup of the latest target completion. The isolated 41,609-source fixture
used an index-only scan for 1,800 absent targets in 1.18 ms.

The canonical Node 24 deployment of `8ac64643aacd2a2c315d6ef6f5654b9b2aac5aa4`
passed 465 tests, 250 evaluations and production smokes. Backup
`deploy-20261215T110745Z-8ac6464` contained an 18,018,387,394-byte dump.
Migration 059 applied. The production read-only target lookup used the
index for 1,436 network questions in 20.34 ms overall.

At 12:29:43 UTC both probes returned 200, all four units were active with
zero restarts, all eight executor heartbeats were fresh and seven leases
were valid with none expired. Capacity and settings version remained 8.
By 12:29:53 UTC 17 AI runs had completed without a failed run. Work included
diagnosis, fragment analysis and deep review. Both original technical
replays remained partial and needed context. The syslog completion timestamp
changed during deployment but its replay predates the switch, so it is not
evidence of a new closure. The 1,669 queued demand searches still had legacy
payloads. Monitor newly scheduled attempts separately. Restart read-only
observation at 2026-12-15 12:29:53 UTC. This short sample does not establish
sustained recovery or verify the three-attempt sequence in production.

## 2026-12-14: Reduce full-text search work during original-question replay

Between 18:12 and 22:50 UTC on `529e07f`, all 253 candidate publications
completed, but 13 attempts timed out in post-publication reconciliation.
Eight stacks ended on the partial replay update and five on the failure
update. PostgreSQL also logged abandoned worker searches starting with
`WITH ranked AS MATERIALIZED`. Demands `691c5cf4` and `ed9aa254` retained
`DEMAND_REPLAY_FAILED`. No recurrence of the earlier deadlock was observed.

Read-only production EXPLAIN ANALYZE on the two original broad searches
measured 10.95 and 16.66 seconds against the 10-second client deadline.
Eight terms expanded into 56 triples for both index matching and ranking.
Splitting the required match count across two halves reduced the same
searches to 4.48 and 7.73 seconds in individual measurements. The change
keeps the three-term threshold, prefix semantics, rank weights, source and
applicability filters, candidate limits and deadlines. It does not establish
the cause of concurrent replay ledger write delays.

The new size regression failed on the expanded query. All 75 focused tests
passed on Node 24 and isolated PostgreSQL 16 after the change. PostgreSQL
returned identical matches and cover-density scores across all subsets of
four through eight terms and samples with repeated and overlapping terms.

The canonical Node 24 deploy of `3b93dbd208f8aa9205bf55dde59109a46a2443ca`
passed 460 tests, 250 evaluations and production smokes. Backup
`deploy-20261214T225625Z-3b93dbd` contained a 17,914,430,314-byte dump.
At 00:19:33 UTC on December 15, health and readiness returned 200, all
four units were active with zero automatic restarts and all eight executor
heartbeats were fresh at capacity eight. Seven leases were valid and none
expired. There were 51 completed AI runs and no failed runs since startup.
Demand work included diagnosis, fragment analysis, review and publication.

Read-only replay using the deployed code and original stored contexts
returned unknown for both affected questions. The serial-console search
took 5.09 seconds. The first WipeGo replay still timed out. Its next two
searches took 7.95 and 7.37 seconds, the latter under the normal 10-second
deadline. Neither question was closed. Exact Node.js and Hugging Face MCP
replays remained partial and needed incident details. Restart read-only
observation at 2026-12-15 00:19:33 UTC. Track slow searches and replay
writes separately. This short check does not establish sustained recovery.

## 2026-12-14: Allow demand references during discovery lease updates

PostgreSQL recorded four deadlocks on `ac1476a` between December 13 at
20:19 UTC and December 14 at 14:16 UTC. The scheduler updated a demand
while discovery held the task row and needed the demand. PostgreSQL's
foreign-key check needed a key-share lock on the referenced task, which
the lease lookup's FOR UPDATE blocked. Two deadlock reports show the
pipeline_tasks key-share check explicitly.

The lease lookup now uses FOR NO KEY UPDATE. The task ID stays immutable,
lease writers still exclude each other, and heartbeat SKIP LOCKED and
token checks remain intact. The two-session PostgreSQL 16 regression
failed at findPipelineLease with 55P03 before the change. All 27 recovery
and urgent learning tests passed on Node 24 after it, including rejection
of the spent token.

Separately, nine partial-replay updates timed out after publication in the
six-hour sample. All 405 candidate publication tasks completed. The sample
did not identify the blocking sessions for those timeouts. Track them
separately from the confirmed deadlock.

The canonical Node 24 deploy of `529e07f44c98dedd2fa81db1395987e996d78088`
passed 459 tests, 250 evaluations and production smokes. The backup at
`deploy-20261214T165036Z-529e07f` contained a 17,879,991,457-byte dump.
The script restored the enabled pool at capacity eight. Health and readiness
returned 200. All four units were active with zero automatic restarts.

Three claims timed out waiting for the capacity lock at 18:11:16 UTC
during pool startup. No further claim timeout, partial-replay timeout or
deadlock appeared through 18:12:10 UTC. All eight heartbeats were fresh,
five leases valid and none expired. Thirteen new AI runs completed without
a failed run. Tasks included three diagnoses and a technical draft. Both
original MCP replays still needed incident evidence and returned partial
answers under their existing IDs. Read-only observation restarts at
2026-12-14 18:12:10 UTC. This short sample does not establish long-term
recovery or resolve the separate timeouts.

## 2026-12-10: Store technical state-change risk under the shared revision name

On `c7103aa`, publication `bfbc1b63` for demand `64c86ea3` exhausted
five attempts at 21:49 UTC after a successful independent review. The
database rejected `changes_state` under `knowledge_revisions_risk_level_check`.
There were 12 such exhausted publication tasks across seven demands. Only
one was still the latest answer for its demand.

Domain revision persistence now uses `changes_config` for the core
`changes_state` risk, including revision deduplication. Reads convert it
back for the domain API. Migration 058 queues one ordinary publication
attempt for each still-current answer affected by this specific mismatch.
It checks the completed review and feedback binding and preserves exhausted
tasks and immutable revisions. The worker revalidates the original binding,
source evidence and approval before publishing. All 38 technical-demand
integration tests passed on Node 24 and isolated PostgreSQL 16, including
idempotent recovery and an exact repeat that remains partial.

The canonical Node 24 deploy of `ac1476a2652bb6d810581716763bc77a0087bf04`
passed 458 tests and production smokes. Migration 058 ran against a verified
17,280,301,212-byte backup. Replacement publication `d1b08db9` succeeded on
its first attempt. The active revision retains `changes_config` storage and
`dangerous=true`. The exact replay remained partial and the demand returned
to `TECHNICAL_EVIDENCE_INCOMPLETE`. The old task remains failed with five
recorded attempts.

At 23:55:01 UTC, all four services were active with zero automatic restarts.
All eight executor heartbeats were fresh, seven leases were valid and none
had expired. Eight AI runs and the recovered publication had completed
since the switch. The two exact Node.js and Hugging Face replays remained
partial with the same missing context.

Read-only observation restarts at 2026-12-10 23:55:01 UTC on `ac1476a`.
Track mechanical publication errors and exact original-question closure.
Deployment evidence is in `tmp/20261210-technical-risk-deploy.log`.

## 2026-12-07: Return all deterministic technical artifact rejections to the task

On `70122c8` at 16:15 UTC, the 15-minute confirmation found 28
`TECHNICAL_PROVENANCE_NOT_IN_TASK` and 35
`TECHNICAL_REVIEW_WITHOUT_SUPPORTED_ANSWER` rejections. Review `5f046c22`
exhausted five AI attempts. Its proposed answer was partial with no candidate.
Draft `a0c29e87` recorded four failed AI attempts with an unbound citation
and was on its fifth. The coordinator retried the same artifact up to six
times per attempt because the December 6 fix recognized only
`TECHNICAL_CANDIDATE_INVALID` as deterministic.

The coordinator now uses the same set of deterministic rejections as the
researcher response. It reports those errors to task handling after checking
for a recorded submission. Transport retries and the existing task attempt
budget still apply. Drafts and reviewers now check the URL, hash and literal
quote against the same leased fragment. Reviewers preserve gaps without
approving a null candidate. Server checks for source binding and approval
remain in force. All 14 targeted Node 24 tests passed.

The canonical Node 24 deploy of `c7103aa688f3aab9b125583f4619d5fed6404d8a`
passed 457 tests and production smokes. The verified backup was
16,731,411,276 bytes. At 17:32:22 UTC, all four services were active with
zero automatic restarts. All eight executors had fresh heartbeats, eight
valid leases and none expired. Since the switch, 45 AI runs completed.
The queue advanced through diagnosis, fragment analysis, independent
technical review and other candidate publications. The first slice
showed no warnings. The exact Node.js and Hugging Face replays remained
partial and still required incident evidence.

Read-only observation restarts at 2026-12-07 17:32:22 UTC on `c7103aa`.
Track rejected submissions per AI attempt, independent reviews, and exact
original-question closure. Deployment evidence is in
`tmp/20261207-technical-artifact-deploy.log`.

## 2026-12-06: Stop resubmitting candidates with unsupported versions

On `6e32f13` at 16:12 UTC the researcher logged 30
`UNDOCUMENTED_VERSION_CONTEXT` rejections in the preceding 30 minutes.
Independent review `9f8da86b` for demand `f8604715` exhausted five AI attempts.
Each attempt resubmitted the same rejected artifact up to six times. The
review received a partial macOS diagnostic with no public OS version, while
the private request specified 27.0.1. No leased excerpt documented that
version. The reviewer instructions did not say how to preserve that omission
in a repaired candidate, and the bridge returned only generic context feedback.

Draft and review instructions now keep unsupported versions out of published
context and preserve the specific gap in the private answer. The existing
validator still rejects unsupported versions. The bridge returns actionable
feedback and skips transport retries for this deterministic rejection. The
existing task attempt limit and retries for ambiguous delivery still apply.
All 11 targeted Node 24 tests passed, including the regressions for version
validation feedback and identical resubmissions.

The canonical Node 24 deploy of `70122c878012cec25559d8d20db6cf7a4c18963d`
exited successfully after 454 tests, production smokes and verification of
the 16,560,109,073-byte backup. The four services were active with zero
automatic restarts. At 17:32:34 UTC, all eight executors had fresh heartbeats,
seven leases were valid and none had expired. Operator capacity remained
eight. Since the switch, 97 AI runs completed. The queue advanced through
diagnosis, fragment analysis, independent candidate review and publication.
The short slice found no new version validation errors or post-switch
technical drafts or reviews. A new window for `f8604715` had reached a partial
review before the switch. The exact Node.js and Hugging Face replays still
required the same incident evidence and remained partial.

Read-only observation restarts at 2026-12-06 17:32:34 UTC on `70122c8`.
Track technical draft and review completions, repeated version validation
errors and complete original-question replays. Deployment evidence is in
`tmp/20261206-technical-version-deploy.log`.

## 2026-12-02: Skip consumed spans before ranking technical evidence

On `fdea3b6` around 21:50 UTC, the worker logged nine PostgreSQL `57014`
timeouts in 35 minutes from the technical answer evidence query. Two drafts
and two independent reviews completed in that window. All eight executors
had fresh heartbeats and valid leases. The separate worker restart during
the morning PostgreSQL package upgrade did not recur.

Read-only plans showed the query evaluating full-fragment keyword relevance
before excluding consumed spans. One demand had 3,070 linked fragments and
288 recorded windows. Filtering consumed spans before scoring took 343 ms
instead of 1,795 ms on that demand, 285 ms instead of 1,162 ms on a second,
and 129 ms instead of 310 ms on a third. The same source links, span offsets,
evidence hashes, full-fragment scores and ranking determine the next window.
With the latest recorded window held out of each read-only comparison, the
old and revised queries returned identical ordered rows for two demands
(14 and 2 rows). All 56 technical-demand and urgent-learning integration
tests passed on Node 24 and isolated PostgreSQL 16.

The canonical deploy of `6e32f13d644c420400bfadbdedc77a91c25d67b5` passed
452 tests, the production smokes and backup verification. The backup archive
was 15,917,698,872 bytes. The worker started at 23:03:51 UTC and the local
Luna pool resumed after the switch. At 23:10:10 UTC all four services were
active without automatic restarts. All eight executors were fresh, with
eight valid leases and none expired. Since the switch, 14 technical drafts
and one independent review had completed, with no technical scheduling
timeouts or newly created evidence windows in the first observation slice.
The Node.js and Hugging Face exact replays remained partial and returned
the same missing incident context.

The read-only observation restarts at 2026-12-02 23:10:10 UTC on `6e32f13`.
Track technical scheduling timeouts, new evidence windows, independent
reviews and full original-question replays. Deployment evidence is in
`tmp/20261202-technical-span-deploy.log`.

## 2026-11-30: Count only actionable demand work during urgent refill

At 09:39 UTC on `ec5364e`, demand `27b14d51` had sat in processing since
the previous evening. Its latest source run had drained all fragments and
published 11 candidates, with two candidates waiting for publication repair.
Production had 41 queued deep reviews and none completed since November 24.
Of those queued tasks, 32 served published demands and nine served demands
marked `CONTEXT_REQUIRED`. Eight of the nine were Low reviews, filling the
Low refill count at the selected capacity of eight. Neither review profile
had a current circuit entry. Over 45,000 Low candidates were eligible for
review on other open demands and had no review reservation.

Urgent refill now uses the same demand eligibility as claim ordering for
both the ready count and source/candidate selection. A demand awaiting
user context no longer crowds out actionable review, analysis or
verification. Its tasks retain their existing lower-priority claim path.
The Node 24 PostgreSQL regression left the context-blocked task queued and
claimed the newly materialized review. All 37 technical-demand integration
tests and TypeScript checks passed.

The canonical Node 24 deployment of
`fdea3b6bdeb81559c33e72ef50f0afb728df444f` exited 0 with 452 tests,
250 evaluations, a verified 15,500,324,475-byte backup, build, migrations,
grants and production smokes. Services switched at 10:47:58–10:48:25 UTC.
All four were active with zero automatic restarts. At 10:56:43 UTC,
all eight executors were fresh with eight valid leases and none expired.
Three newly scheduled demand deep reviews had completed, three were
running and eight were queued. The exact Node.js and Hugging Face replays
still returned their original partial answers and explicit missing context.

The read-only observation restarts at 2026-11-30 10:56:43 UTC on `fdea3b6`.
Track claim and completion of actionable deep reviews, whether the older
processing demands advance, leases and full replays. Deployment evidence
is in `tmp/20261130-context-ready-deploy.log`.

## 2026-11-26: Keep full release snapshots out of routine publication

Production on `9453829` logged four candidate-verification read timeouts
and two candidate-publication read timeouts between 15:00:54 and 15:02:11
UTC. The publication stack reached the full `release_items` copy, which
holds the release lock and candidate locks while copying the active state.
Release sequence 127680 was consumed without a committed release. The
last committed checkpoint was 49920 on October 8. The active state had
about 770,000 records by this check, and the copy exceeded its 60-second
deadline. Delta releases continued and no expired leases remained.

Publications and compensating releases now append deltas when a base
release already exists. Activation rebuilds the target state from the
nearest existing snapshot and the latest change per item on the target's
parent chain, including deactivations. The activation transaction stays
atomic. In a read-only production check, reconstruction across 76,325
deltas matched all 769,755 active item/revision pairs in 8.7 seconds.
The Node 24 PostgreSQL regression published at the former checkpoint
boundary and restored both the previous release and the new delta.
Type checking passed.

The first deployment attempt stopped at the admin authorization test because
its database fixture accepted SQL strings only. After the fixture accepted
query configurations, the canonical Node 24 deployment of
`ec5364ee23d3b50ca489340d3a4e6dd8fbfef52a` exited 0. All 451 tests, 250
evaluations, builds, migrations, grants and production smokes passed. The
verified backup is 15,125,636,003 bytes in
`/var/backups/clideck-mcp/deploy-20261126T151017Z-ec5364e`.

The four services switched at 16:12:57–58 UTC. At 16:20:21 UTC, all were
active with zero automatic restarts. All eight executors were fresh, all
eight leases valid and none expired. There were 45 completed AI runs,
including 23 technical drafts and 21 independent reviews. Three technical
publications created delta releases 127690–127692. Fresh researcher logs
showed artifact validation rejections and no query read timeouts. Both
original questions still gave partial answers with specific missing context.

Restart the 72-hour read-only observation at 2026-11-26 16:20:21 UTC on
`ec5364e`. Track publication at former checkpoint boundaries, verification
submissions, leases and complete original-question replays. The short
baseline did not cross a former checkpoint boundary. Deployment evidence
is in `tmp/20261126-checkpoint-publication-deploy-retry.log`.

## 2026-11-21: Separate technical evidence lookup from scheduler writes

Production on `96fc4ea` at 08:37 UTC had eight fresh executors and no
currently expired leases, but 19 AI runs started in the preceding 30 minutes
had ended with `LEASE_EXPIRED`. The confirmation slice found two exhausted
diagnosis tasks and continuing submission timeouts. PostgreSQL captured a
42-second worker transaction ranking technical evidence while two
verification submissions waited on its candidate locks, one for 31 seconds.
A further request was waiting on a task lock held by one of those submissions.

The general scheduler reserved publication candidates before scanning linked
sources for technical answers. Moving the demand row lock later in the prior
release left those earlier scheduler locks in place for the full scan.
Technical draft refill now uses the existing worker learning maintenance.
Each draft has its own transaction, ranks evidence independently of shared
scheduler writes, and rechecks the demand and Pause at enqueue time. It keeps
the operator-selected refill capacity and the existing draft, review,
publication, and exact-replay gates.

On Node 24.22.1, 112 focused PostgreSQL tests passed after migrations, seed,
applicability reindex, and production grants. The new regressions cover
separate scheduler entry points, deduplication, and Pause during evidence
lookup. Existing cases still cover new evidence after partial review.

Canonical Node 24 deployment of `09e246464d42343eee458f47cdfb8f58d4dff8fa`
exited 0 with 448 tests, 250 evaluations, build, and production smokes.
The verified backup is 14,392,487,536 bytes at
`/var/backups/clideck-mcp/deploy-20261121T084403Z-09e2464`. All four services
switched at 09:43:26 UTC. At 09:48:10 UTC all eight executors were fresh, and
all eight leases were valid. Nine AI runs completed, including candidate
verification and technical answer review. The two unchanged MCP questions
returned partial answers under their original IDs with specific missing
context. This initial check also uncovered the diagnosis issue below.

The initial 72-hour window ended at 02:28:07 UTC. It had no recurrence of
collateral fragment failure, and seven demands reached complete replay.
The Node.js and Hugging Face sample replays remain partial with concrete
missing context.

## 2026-11-21: Release diagnosis leases during exact-question search

After `09e2464`, diagnosis submissions still timed out. PostgreSQL at
09:48 UTC captured two researcher transactions reading broad coverage for
about a minute, each blocking a submission or failure handler on its task
row. This time the expensive SQL was the diagnosis replay ranking query.
By 09:51 UTC, 27 verification tasks and one technical draft had finished,
with zero verification submission timeouts since switch. Diagnosis had
16 submission timeouts and two terminal lease failures in the same slice.

Diagnosis now searches using the stored original question and context in a
read-only transaction before taking task, demand, or topic write locks.
PostgreSQL applies a deadline below the existing client query timeout. If
replay times out, the diagnosis can still record the gap and continue
research. The write transaction validates the live lease and unchanged inputs
again. Closure still requires complete diagnosis and complete replay, and it
checks that the matching revision is still active.

On Node 24.22.1, 115 focused PostgreSQL tests passed. The new concurrency
cases acquire the original demand and task rows from another connection
during replay and verify that changed context or an expired lease blocks
the subsequent write.

Canonical Node 24 deployment of `9453829f7f0c949b3b4dd3f3a3fc6132f182a495`
exited 0 with 451 tests, 250 evaluations, build, and production smokes.
The verified backup is 14,393,816,139 bytes at
`/var/backups/clideck-mcp/deploy-20261121T095401Z-9453829`. Services switched
at 10:53:40–41 UTC and all four reported active with zero automatic
restarts. At 10:58:09 UTC, all eight executors were fresh with eight valid
leases and zero expired. Twelve AI runs completed, including three demand
diagnoses, four candidate verifications, and one independent technical
answer review. A candidate publication also completed. The final baseline
had no lock waiters or server warnings since switch. Both exact MCP replays
returned their original IDs and specific missing context with partial
answers. The sample has no complete publication. The Node.js request still
stores 27.0.1 as the OS version separately from the component version.

New read-only 72-hour observation starts at 2026-11-21 10:58:09 UTC on
`9453829`. Track diagnosis and verification submissions, lease recovery,
technical draft and review progression, and complete original-question
replays. Evidence is in `tmp/20261121-diagnosis-replay-{deploy,acceptance}.log`.

## 2026-11-18 01:27 UTC: Make batch failure isolation independent of error codes

The November 17 fixes isolated specific error codes. The deployed SQL still
allows an exhausted verification lease or a failed deep-review/publication
batch to cancel unrelated pending work. Production has a terminal
`candidate_verification` lease in the previously recovered run
`87e7fc1c-4eb1-4eb8-a218-319fdbe6a50b`. Its recorded bulk failure was attributed
to auth and repaired by migration 056. PostgreSQL tests reproduce the remaining
failure paths with untouched work and an active review lease.

- Only document-wide acquisition, conversion, chunking and source publication
  can terminate a run immediately after task failure. Other failed tasks keep
  their own terminal state and the reconciler waits for pending fragments,
  tasks and reviews to drain. Source failure and cancellation stay explicit.
- The exact Node.js replay at 01:20 UTC gave `partial` with learning
  unavailable. `pg_stat_activity` captured a `transactionid` wait for more
  than ten seconds. The Hugging Face replay at 01:21 showed the lock on
  `knowledge_demands` while the blocker was scheduling evidence selection,
  source preparation and candidate work. It eventually returned `partial`
  with its existing learning ID. Logged request recovery now commits in its
  own worker maintenance transaction and does not run while paused. Technical
  synthesis reads evidence before taking a demand lock and rechecks the
  original question, context, diagnosis and in-flight stages before enqueue.
  Technical discovery skips the expensive network reuse scan whose results it
  could never use.
- Before the change, three additional batch failure cases and the intake
  transaction case reproduce against PostgreSQL. Afterward 135 focused tests
  pass, including recovery with production grants, Pause/Resume, rejecting a
  draft after feedback changes, and exact publication replay through an
  independent review.
- The learning snapshot before deployment has 1,359 open questions, including
  1,314 older than a day, and zero complete replays in the last 30 minutes.
  Of 612 completed demand tasks, 99 discoveries found no new evidence and
  there were no background completions. Node.js and Hugging Face remain open.

Canonical Node 24 deployment of `96fc4ea95ef63dcd60165e2128c58a3980f3e50c`
exits 0 with 446 tests, 250/250 evaluations, build and all production smokes
passing. Verified backup is 13,961,630,081 bytes in
`/var/backups/clideck-mcp/deploy-20261118T012917Z-96fc4ea`. Services switched
at 02:24:15–16 UTC. Health/ready and all four services are healthy with zero
restarts. At 02:28:07 UTC eight executors are fresh, seven leases valid and
none expired. Thirteen AI runs completed, including analysis and verification.
The recovered cohort has 1,511 analyzed and 427 published spans, with zero
provenance mismatches. Its 64 previously failed spans have attempted work.
No post-switch batch failure has terminalized untouched fragments in the
sample and no intake logs await recovery. The initial journal has no warning.
Both exact replays now return their original learning IDs with `discovering`
and concrete missing context. Both remain partial, with the latest independent
reviews unresolved and no new answer publication. The Node.js query still
stores 27.0.1 as the OS version. The technical evidence window counts are
133 and 84. One other demand closed in the 30-minute aggregate. The 14 recent
completed tasks are demand work. Evidence: `tmp/stability-{initial,followup}-*.json`,
`tmp/stability-deploy.log` and the pre-deployment `tmp/stability-ledger-*.log`.

New read-only observation baseline: 2026-11-18 02:28:07 UTC. Use the existing
six-hour snapshots over 72 hours from this baseline. Check for collateral
fragment loss, stalled leases, incomplete intake recovery and actual
evidence/replay progress. Track partial answers and missing context separately
from complete replays. A corrective deployment restarts the window. The
post-switch sample establishes the baseline and the 72-hour check is open.

## Handoff as of analysis/verification failure isolation, 2026-11-17

Deployed application: `7a70625ede35a272cf4223df852b90899fc99f8a`, canonical
clean-main Node 24 workflow exit 0, after `edb50e8`. All 441 tests, 250/250
evaluations, builds, validated 13,939,084,543-byte backup, migrations/grants,
reconciliation/indexes/stats and smokes pass. Backup:
`/var/backups/clideck-mcp/deploy-20261117T205543Z-7a70625`.
Services switch at 21:54:19/20 UTC; health/ready pass and API/worker/admin/
researcher are active with NRestarts=0. At 21:59:39 UTC, eight executors are
fresh, eight leases valid/none expired, and 30 AI runs complete since switching.
Enabled state, capacity 8/settings v8 and Luna/High model profiles are unchanged;
worker UPDATE on knowledge_items remains denied.

The correction keeps exhausted fragment-analysis authentication and the two
confirmed verification platform failures local while other evidence/reviews
remain. Failed task attempts stay finite and visible. Migrations 056/057
restore 26,023 untouched spans into 34 separate processing versions, with zero
full-cohort provenance mismatches and unchanged failed history. Migration 056:
32 runs/25,108 spans, including 79 analyzed and eight published by 21:59:39;
none failed. Migration 057: two runs/915 spans queued, none failed; these two
runs have not yet been analyzed. Seven restored analyses and six restored
verifications have completed by 21:58:48. This establishes actual source
progress, not closure of the original user questions.

Exact Node/Hugging Face replays remain partial, learning status unavailable
because the two replay ledger writes hit known query read timeouts. Latest
technical drafts and independent High reviews are completed on separate agent
runs, but unresolved/unknown, with no publication/revision. Node macOS 27.0.1
remains an OS version; component version is null. Missing incident evidence
and uncovered public workflow capabilities remain; neither question is closed.
The 21:58 learning aggregate has 1,353 open demands, 1,310 older than a day,
one closure (not either stable technical question), ten recent completed tasks
all in the demand class, no background completion, and one empty discovery.
Two warning-level learning-ledger timeouts remain in the acceptance journal;
this correction does not claim to fix authentication itself or all timeouts.

New read-only observation baseline: 2026-11-17 21:58:30 UTC. The 21:59:39
follow-up is a short acceptance, not completed extended soak. Older handoffs
below are historical; the November 13 window failed evidence integrity.

## Handoff as of fragment authentication isolation, 2026-11-17

The November 13 observation window failed the evidence-integrity criterion.
The compact November 17 19:40 UTC slice is operationally healthy (four active
services/NRestarts=0, eight fresh executors, eight valid/no expired leases,
capacity 8/settings v8, 448 AI completions in thirty minutes), but scoped
confirmation finds 32 restored runs failed with `CODEX_AUTH_FAILED` and
25,216 never-attempted spans bulk-failed. A minimal correction is prepared:
keep exhausted fragment-analysis authentication failure local while other
evidence/reviews remain. The failed task retains its five-attempt limit.
Migration 056 preserves old history and recovers only latest-run, saved,
zero-attempt evidence with no disposition and the exact cleanup timestamp;
the guarded preflight count is 32 runs/25,108 spans. Fourteen focused actual
PostgreSQL regressions and type checks pass. Canonical deployment and measured
acceptance are pending. The previous deployed application remains `58ca0aa`.
Underlying authentication failure is classified, not proven to be expired
credentials; current executors are completing work. Do not restart them as a
substitute for this correction. Stable Node/Hugging Face demands remain open.

## Handoff as of candidate-publication state correction, 2026-11-13

Candidate-publication failure isolation is deployed as
`58ca0aa3a6c1fc83de71c49eaa63ad03fb78c3a7` through the canonical clean-main
Node 24 workflow, exit 0. All 432 tests, 250/250 evaluations, builds, validated
13,321,514,144-byte backup, migration/grants, indexes/stats and smokes pass.
Record-publication retries/exhaustion no longer reset or fail a concurrently
extracting source. Migration 055 restores the confirmed incident's 313
untouched spans into run `cce6380d-4189-4ea1-a0e8-73910e3d4db9`, preserving the
failed run and published revisions; all restored provenance matches. At
20:31:55 UTC its first sixteen spans are reserved in queued analysis, 297
remain queued. Since switching at 20:27:00 UTC, 25 AI runs, five analyses and
six fidelity checks complete. All four services are active/NRestarts=0;
eight executors are fresh, eight leases valid/none expired. Capacity 8,
settings v8, enabled state and model profiles remain unchanged. Exact
Node/Hugging Face replays remain partial with specific missing incident
context and still-uncovered public workflow capabilities; neither question
is closed. No fresh warning/error appears in the initial acceptance journal.
At 20:33:21 UTC the restored run has completed its first analysis: sixteen
spans analyzed, sixteen analyzing and 281 queued, with zero provenance
mismatches. Since switching, 48 AI runs, seven analyses, eight fidelity checks
and one candidate publication complete; eight executors are fresh, seven
leases valid/none expired. One bounded artifact rejection and one exhausted
fragment continuation remain visible; the restored run continues extracting.
The publication query timeouts that triggered the backward transition are
not claimed fixed. New read-only baseline: 2026-11-13 20:31:55 UTC, not a
completed extended soak. The earlier fragment-recovery observation window
failed this integrity criterion; the older handoff below is historical.

## Handoff as of fragment exhaustion deployment, 2026-11-13

Fragment exhaustion correction is deployed as `8d1efa3` through the canonical
clean-main Node 24 workflow, exit 0. All 428 tests, 250/250 evaluations, builds,
validated backup, migration/grants, reconciliation, indexes/stats and smokes
pass. One exhausted continuation now fails only exhausted members; other spans
and pending reviews continue. Migration 054 restored 338,667 untouched spans
into 284 separate processing versions while retaining failed history and
published revisions. The sampled source has all 1,387 untouched spans queued in
recovery run `e583f990-993e-4dbc-a9eb-504d76923316`; its bounded provenance check
has zero mismatches. At 14:29 UTC, two recovered analysis tasks have completed,
with sixteen restored spans analyzed. Eight executors are fresh, six leases
valid/none expired; 41 AI runs, ten analyses and one publication have completed
since switching. Capacity/settings/models remain unchanged. Exact Node/Hugging
Face replays remain partial, with specific missing incident context. Neither
question is closed. At 14:32 UTC, 88 AI runs have completed, with 51 recovered
spans analyzed, nine recovered analyses and two recovered verifications complete;
all eight executors are fresh with eight valid/no expired leases. Known journal
timeouts and bounded quality rejections are
not claimed fixed. New read-only baseline: 2026-11-13 14:29:25 UTC, not a
completed extended soak. The November 9 observation window failed this evidence
integrity criterion; the prepared/deployment-blocked notes below are historical.

Live application: `8d1efa3dae9fd51d81d18030b9e0831646e02972` on
`100.116.82.78`, deployed through `ops/scripts/deploy-production.sh`.
Pipeline enabled, capacity 8, operator settings version 8. Luna remains
`gpt-6-luna` low; High remains `gpt-6-luna` medium with `gpt-5.6-terra` medium
fallback. The local AI pool uses Standard scheduling.

- **Fidelity claim correction deployed:** the operator committed the pending
  documentation changes. Canonical clean-main Node 24 deployment exits 0 after
  all 425 tests, 250/250 evaluations, builds, validated backup, database checks,
  switch and smokes. Services start at 01:53:54/55 UTC. At 01:58:48 UTC, 31 AI
  runs and five fidelity checks have completed; eight executors are fresh and
  eight leases valid, none expired. At 01:59:26 UTC, 44 AI runs, five fidelity
  checks and one publication have completed. Health/ready pass; all four
  services are active/NRestarts=0. Operator settings, models and worker item
  UPDATE denial are preserved. Docker and clean-main blockers are resolved.
- **Remaining scope:** one source-discovery reuse timeout and one learning-ledger
  timeout occur in the short acceptance window, alongside bounded unsupported
  technical-answer review rejections. They are not fidelity claim timeouts and
  this correction does not claim to resolve all database errors. Exact
  Node/Hugging Face replays remain partial, with 122/72 evidence windows and
  specific missing incident evidence. Neither original question is closed.
- **Read-only observation baseline:** November 9 01:58:48 UTC. This short
  acceptance is not a completed extended soak. The blocked deployment and
  Docker-unavailable observations below are historical.

- **Fidelity claim outage, November 7 — correction prepared, deployment blocked:**
  At 12:41/12:42 UTC health/ready and all four services are healthy/NRestarts=0,
  but all eight executor heartbeats are stale, no leases are active and 1,119
  tasks are queued. Last executor heartbeat/AI completion: 08:40:26 UTC. The
  Standard launchd pool and its tunnel are running; repeated claims return
  `RETRYABLE_INTERNAL_ERROR`. Researcher warning logs contain 104 query read
  timeouts in five minutes, so a level>=50-only error summary misses this
  failure. A scoped PostgreSQL sample shows one fidelity claim's second payload
  update waiting on the scheduler's `knowledge_demands` row lock while holding
  `clideck-mcp:ai-capacity`; seven other claims wait behind that capacity lock.
  Correction combines payload normalization with the first lease update.
  Type checks and 16 focused tests pass; the new PostgreSQL concurrency
  regression is still unexecuted because Docker Engine is unavailable and
  Docker Desktop is not running. No restart, production mutation or deployment
  has been performed. The November 6 observation window failed; no replacement
  baseline or completed extended soak is claimed. Next: start Docker Desktop,
  demonstrate regression failure before/pass after, then canonical clean-main
  Node 24 deployment and acceptance. Original Node/Hugging Face replays remain
  partial, with specific missing incident evidence; neither question is closed.

- **Publication/QA locking, November 6 — deployed:** Docker Engine responds
  again without a restart by this run. The PostgreSQL concurrency regression
  passes under worker/researcher grants, including unrelated-row concurrency;
  nine focused locking/counter/recovery tests pass. Canonical clean-main Node
  24 deployment of 9020527 exits successfully after all 424 tests/250 evals,
  builds, validated backup, migrations/grants/reconciliation/index/stats and
  smokes. Four services switch at 13:22:45 UTC, active/NRestarts=0. Local AI
  pool restarts with Standard scheduling; capacity/settings/models unchanged.
  At 13:26:19 UTC nine AI runs and five fidelity checks have completed, eight
  executors are fresh, seven leases valid/none expired, no fresh server errors.
  Follow-up at 13:27:35 UTC: 26 completed AI runs, eight fidelity checks and one
  completed publication, with continued discovery/analysis/technical work.
  Other previously observed demand/source lock paths and post-commit timeouts
  are not claimed fixed. Exact Node/Hugging Face replays remain partial; neither
  question is closed. New read-only baseline: November 6 13:26:19 UTC, not a
  completed extended soak. The Docker blocker and November 3 baseline below
  are historical.

- **Confirmed scheduling failure, November 3:** actual executors report
  "workspace routing discovery timed out". The initial bsexec/bootstrap
  explanation was premature: the e2c4a6a deployment did not restore execution,
  and a new pool still failed while its own managerpid check passed. A controlled
  two-level launchd experiment on macOS 27.0.1 reproduces the real 223-second
  failure with ProcessType=Background; the identical Standard job succeeds in
  4.318 seconds. The minimal correction changes only the local AI pool's
  ProcessType to Standard and removes the unhelpful bootstrap guard/tests.
  The SSH tunnel stays Background. Nine runtime tests and type checking pass.
  Installed from clean main 2b0e442 at 16:28:18 UTC. At 16:29:23 UTC ten AI
  runs have completed, all eight executors are fresh with eight valid/no expired
  leases and no fresh server errors. Operator settings remain enabled/version
  8/capacity 8. No models, Pause, authentication or network controls change.
  New read-only baseline: 16:29:23 UTC, not an extended soak or closure of the
  still-partial original Node/Hugging Face questions.
  Follow-up at 16:31:38 UTC: 66 successful AI completions, one publication and
  continued review/discovery/analysis progress, eight fresh executors and eight
  valid/no expired leases; no AI failures since the configuration correction.

- **Technical discovery, October 30:** the 13:02/13:03 UTC slices confirm repeated
  discovery without new evidence for the original Node/Hugging Face questions.
  Node discovery incorrectly reports missing Node.js 27.0.1 documentation, although
  27.0.1 is the requested macOS version. Leased discovery retains only the legacy
  version envelope; technical answer tasks already receive separate OS/component
  dimensions. The correction adds that existing normalized scope to leased technical
  demand context and explains its use in discovery. Two regressions fail before
  the change; 73 focused tests pass after it. Canonical deployment passed 423
  tests/250 evals and all smokes; four services switched at 13:53:33 UTC and the
  local pool restarted afterward. At 13:57:12 UTC all eight executors were fresh,
  with seven valid/no expired leases, 47 completed AI runs and one completed
  publication since switching. A real discovery lease carries requested_context.
  Neither original question is closed; their next post-switch discoveries have
  not completed in this short acceptance. New read-only baseline: October 30
  13:57:12 UTC, not an extended soak.

- **Publication history, October 28:** repeated full candidate-history scans
  exhausted publication retries. Migration 053 adds the published-origin index;
  the same read-only production query now takes 14.957 ms instead of exceeding
  eight seconds. Canonical deployment passed 421 tests/250 evals. In the saved
  failed batch, 40 records published and ten returned to quality review; all 19
  historical-run counters match actual published totals. At 10:28:07 UTC eight
  executors were fresh, with seven valid/no expired leases, 78 completed AI runs
  and seven completed publications since switching. One follow-up demand
  reconciliation timeout did not recur in the confirming fresh slice. Original
  Node/Hugging Face replays remain partial; the prepared-source backlog without
  live work was zero in the initial slice. New read-only baseline: October 28
  10:28:12 UTC; this is not a completed extended soak.
- **Prepared evidence, October 27:** the urgent analysis source scan let sources
  without available fragments occupy its LIMIT 16 and hide prepared user
  evidence. Eligibility now precedes that limit. Canonical deployment passed
  420 tests and 250 evals. Three sampled prepared sources completed analysis;
  additional batches and candidate verification advanced. At 04:55:17 UTC all
  eight executors were fresh, with eight valid/no expired leases and 61 completed
  AI runs since switching. The two oldest sources and the wider backlog were
  still open at that acceptance; exact Node/Hugging Face replays remained partial. Five bridge
  heartbeat-write timeouts clustered at pool startup; the confirming fresh log
  slice has none. New read-only baseline: 2026-10-27 04:55:32 UTC, not an extended soak.
- **Runtime recovery observed, October 24:** the 03:06 and 09:09 UTC slices have
  796 and 892 successful AI runs in 30 minutes, respectively; the earlier
  background Codex failure is no longer present in these slices. No runtime
  replacement, restart or application change was made by this monitoring run;
  the recovery cause is unestablished. Both exact questions remain partial,
  although new drafts/reviews and evidence windows now advance. This is not
  complete question closure or a completed extended soak.
- **Failure persistence, October 24:** retry prefixes could overflow the event
  message constraint and roll back failure/lease updates. Final event text is
  now bounded at insertion; full bounded task diagnostics and existing retry
  limits remain intact. Canonical deployment passed 418 tests and 250 evals.
  At 09:54 UTC all eight lanes were fresh, with valid/no expired leases and
  thirteen completed AI runs. No fresh event-constraint errors were observed;
  a natural long-message retry has not yet occurred in this short slice.
- **Prior runtime blocker, October 22:** services and leases remained healthy, but real
  AI completions stopped at 18:56:13 UTC. At 20:58 and 21:17, every finished
  recent AI run failed with CODEX_PROCESS_FAILED (55 failures/no completions in
  each 30-minute slice). A controlled CLI run in the pool's bootstrap context
  fails configuration loading with "Failed to synchronize managed preferences
  (code -32600)"; the same runtime/model/schema/payload works from the active
  app context. Bundled 0.163.0-alpha.10.2 and standalone 0.163.0/0.162.0 reproduce
  the bootstrap error. No replacement was activated, management settings were
  not bypassed, and no restart/deployment was used. See evidence and limits
  below. Its failed observation window is historical; the October 24 snapshots
  above establish renewed execution, not a root-cause runtime correction.
- **Learning, October 20:** metadata-contract and mixed private/public evidence
  corrections and the repeated-item publication correction remain deployed.
  Current canonical deployment passed 418 tests and 250 evals. Exact Node and
  Hugging Face replays return partial procedures; macOS 27.0.1 applicability and
  installed library versions are not inferred. The check prioritizes actual
  question closure, repeated discovery and stalled sources, including software
  questions. Repeated-item publication acceptance remains valid, with worker
  identity UPDATE still denied.
  The October 19 claim-order correction is now deployed: all six sampled old
  ready user-gap tasks were claimed; three completed in the first snapshot.
  Both exact original-question/context replays remain partial, not closed.
  The October 20 correction now lets prepared evidence precede empty repeated
  discovery at the same effective priority. All six sampled tasks still waiting
  at switch were claimed: five completed and one is in a bounded artifact retry.
  At 21:28:54 UTC analysis, verification, deep review and technical work use all
  eight lanes. The ready-source backlog remains open; this short result proves
  selection/completion progress, not durable backlog reduction or question closure.
- **Storage, October 19:** owner replaced per-copy approval with automatic
  retention after successful deployment: one daily and one deployment backup,
  current/previous application releases only. Canonical cleanup removed fourteen
  daily archives, eight old deployment directories and nine old releases, after
  the separately approved 266de23 preflight removal. Free space is now about
  148 GiB (39% filesystem use), versus 8.3 GiB before; backup storage is about 20 GiB.
  Future routine rotation under this policy needs no new per-copy approval.
- **Executor recovery:** October 1 expired-lease/scheduler correction remains
  deployed; October 9 checked-out PostgreSQL client error handling is now deployed.
  At October 20 21:28:54 UTC all eight lanes were fresh, with eight valid leases
  and zero expired; nineteen AI runs completed successfully since switching
  (one artifact rejection is retrying). Health/ready, four
  services and canonical API/admin/MCP smokes passed. The read-only window
  restarted at 2026-10-20 21:28:54 UTC and later failed the October 22 runtime
  criterion. The new post-correction read-only baseline is October 24 09:54:48
  UTC; this is a short baseline, not an extended soak or validation of the entire
  knowledge base.
- **Open:** Cisco/Akamai 403 blocks intake; September 21 restored Linux downloads
  only. One public Junos answer is verified below; an extended soak is not established.
- **Learning audit baseline:** 15/20 unknown questions lost diagnosis tasks; a global
  migration-029 trigger silently blocks concurrent inserts while reconciliation
  omits orphan `queued` demands. EVPN falsely closed with OSPF; terminal sources
  strand Fidelity backlog; public stats remain stale since August 30. Corrections
  are implemented below. All 20 later requests retained diagnosis tasks;
  one new public answer is confirmed, 19 gaps remain open; see final acceptance
  below. The entire knowledge base and an extended soak are not yet verified.
- **Grants:** September 21 narrow `source_collections` admin grants are now
  codified in `ops/sql/grants.sql`; preserve the exact columns below.
- **Configuration:** September 8 cluster `jit=off` resolved Overview timeouts;
  preserve/verify after restore or host migration.
- **Policy drift:** old docs claimed universal 0.90/0.95 publication thresholds;
  current Pipeline 2.0 core treats confidence/quality/rollback as metadata.
  Documentation now describes this accurately; no code/policy change was made.
  Preserve remaining core controls and resolve policy changes explicitly.
- **Capacity:** operator-selected 1–8 lanes, no smaller stage cap. Earlier `8/2`, calendar
  blockers and no-push notes below were superseded; they are not instructions.

Resolved incidents are condensed below. Full evidence/test counts and previous
soak snapshots remain at `git show c53a740:docs/PIPELINE_CORRECTIVE_ACTION_LOG.md`.





## 2026-11-17 20:54 UTC: Verification failure also terminalizes unrelated evidence

- **Evidence:** bounded confirmation of latest saved-artifact auth-failed runs
  finds `fcbc52a7-27fe-46f1-b4e8-b34a3eccdf7d` (265 untouched spans) and
  `b0cf95e9-150c-44ac-b59d-d336cf6a8620` (650). Their terminal authentication
  tasks are `candidate_verification`, not analysis. The latter also has
  five-attempt failed `AGENT_REPORTING_FAILED` verification tasks. A third
  verification-affected run, `87e7fc1c-4eb1-4eb8-a218-319fdbe6a50b`, already
  qualifies for migration 056 and its 1,156 spans exist in recovery run
  `ebd1b8e8-02af-45d2-b245-7c77f9fdd949`. The newer-version guard excludes
  it from a second recovery. Current census leaves only the two runs above.
- **Cause:** the same terminal reconciler also treats these two confirmed
  verification platform failures as fatal to unrelated source work, despite
  the failure handler's local candidate transition to deep review. Deferring
  only auth would still allow the observed reporting failure to terminate
  pending work on the second run.
- **Correction:** extend isolation only to verification auth/reporting failure;
  retain mechanical/source failures, other codes and finite task attempts.
  Migration 057 restores only latest saved-artifact auth-failed verification
  runs in the confirmed deployed window, with the same exact cleanup timestamp,
  zero attempts, absent disposition, non-rejected source and immutable-history
  guards. Separate `verify-auth-repair-057-*` processing versions avoid stale
  failed-task ownership. Preflight is two runs/915 spans. No operator settings,
  models, capacity, leases or publication quality thresholds change.
- **Validation:** auth and reporting verification regressions each fail on
  deployed `edb50e8`, cancelling queued reviews despite a live review lease.
  All 18 focused actual PostgreSQL tests and `pnpm check` pass after correction,
  including idempotent migration and newer-version exclusion for both stages.
- **Deployment/result:** canonical clean-main Node 24 deployment of
  `7a70625ede35a272cf4223df852b90899fc99f8a` exits 0. All 441 tests,
  250/250 evaluations, builds, validated 13,939,084,543-byte backup,
  migrations/grants, reconciliation/indexes/stats and smokes pass. Backup:
  `/var/backups/clideck-mcp/deploy-20261117T205543Z-7a70625`. Previous
  application `edb50e8` is retained. Four services switch at 21:54:19/20 UTC
  and remain active/NRestarts=0; health/ready pass. At 21:59:39, all eight
  executors are fresh, eight leases valid/none expired, 30 AI runs complete.
  Enabled state/capacity 8/settings v8 and models are unchanged (Luna
  gpt-6-luna low; High gpt-6-luna medium with gpt-5.6-terra medium fallback).
  Worker item UPDATE remains denied. The two migration-057 runs have all
  915 spans queued, none failed. Combined 056/057 recovery is 34 runs/26,023
  spans with zero content/hash/artifact/locator/evidence-span mismatches and
  unchanged failed history; seven restored analyses and six verifications
  complete by 21:58:48. By 21:59:39, the 056 cohort has 79 analyzed and eight
  published spans, none failed; no 057 analysis is claimed yet.
- **Learning acceptance:** exact original Node/Hugging Face questions and
  contexts are replayed through the global MCP. Both remain partial, with
  learning unavailable; two matching fresh API warnings are Query read timeout
  in the known learning ledger. No auth failure or mass cleanup recurs in this
  short slice. Latest technical_answer and independent technical_answer_review
  tasks are complete on distinct agents/profiles, but both answers remain
  unresolved/unknown without publication or revision. Node OS version 27.0.1
  is separate from component version (null); HF supplies no OS/component
  version. The public cross-layer diagnostic/download workflows remain
  incompletely covered. Node additionally needs incident timestamps, Node
  version/errors, executor/health logs and correlated sleep/network/Tailscale
  evidence. HF needs exact public repository/files/revision, timestamped
  traceback, Python/huggingface_hub versions and download settings without
  credentials. These are concrete gaps, not promises of automatic closure.
  The mandatory learning aggregate records 1,353 open demands, 1,310 older
  than a day; stable questions have 133/84 evidence windows and remain open.
  Ten recent completed tasks are demand-class work (zero background), one
  discovery yields no evidence, and one other demand closes. Agent activity
  and the eight restored publications do not imply complete original answers.
- **Evidence/baseline:** `tmp/fragment-auth-followup-{health,learning,recovery,technical-chain}-20261117.json`,
  `tmp/fragment-auth-exact-replays-20261117.json`,
  `tmp/fragment-auth-final-{progress,journal}-20261117.json`, and
  `tmp/verification-auth-deploy-20261117.log`. New read-only baseline is
  2026-11-17 21:58:30 UTC; the 21:59:39 follow-up is not extended soak.
  Authentication classification and known learning-ledger timeouts remain
  outside the claimed correction.

## 2026-11-17 19:50 UTC: Fragment authentication failure discards unrelated saved evidence

- **Evidence:** `tmp/heartbeat-20261117T1939-{services,health,learning,recovery,technical-chain}.json`
  captures the compact health and learning slice. The scoped confirmation
  artifacts `tmp/heartbeat-20261117T1939-{recovery-confirmation,auth-failure-scope}.json`
  identify 32 failed restored runs and 25,216 zero-attempt spans. Sample run
  `14842dd1-1c3b-49d4-80df-d47c33353e39` lost 416 untouched spans at
  18:34:30 UTC, after analysis task `065bc954-7db0-40c0-bea9-2044a6ff3112`
  exhausted five `CODEX_AUTH_FAILED` attempts at 18:34:03. Current service and
  executor health is good; the classified failure's original stderr is not
  retained, so an underlying credential or network cause is not asserted.
- **Cause:** terminal-run reconciliation treats failed fragment-analysis
  authentication as fatal for the entire processing run. Its cleanup cancels
  pending reviews and bulk-fails unrelated queued fragments even though the
  analysis failure handler already isolates its own reserved batch. Existing
  fragment-exhaustion isolation did not cover this confirmed code.
- **Correction:** defer only `fragment_analysis` / `CODEX_AUTH_FAILED` run
  closure while pending fragments, tasks or reviews remain, retaining final
  closure after work drains. Five-attempt task failure remains visible.
  Migration 056 creates separate recovery versions only for failures since
  the current application's switch at November 13 20:27 UTC, with an actual
  failed analysis-auth task, a chunked saved artifact, no newer run, and
  non-rejected source. Only failed, zero-attempt, undisposed spans with the
  run's exact terminal timestamp are cloned. Content, hashes, locators,
  evidence spans and version metadata are preserved; original failures and
  published revisions are immutable. Guarded preflight is 32 runs/25,108
  spans (`tmp/fragment-auth-recovery-scope-20261117.json`). This guarded
  scope is separate from the gross restored-run cohort; no excluded span is reset.
  No models, operator settings, Pause, capacity, dedupe or lease policy change.
- **Validation:** two regressions fail against the old implementation:
  untouched evidence is discarded and queued/leased verification is cancelled.
  After correction, all 14 selected PostgreSQL tests pass, covering auth
  isolation, drained-run closure, pending reviews, finite retries, idempotent
  recovery, newer-version exclusion, original-history preservation and prior
  fragment/publication fixes. `pnpm check` passes under Node 24. The drained
  run fixture explicitly performs the mechanical worker's reconciliation tick.
- **Deployment/result:** canonical clean-main Node 24 deployment of
  `edb50e8973d8a2042a64185a9237977af096df09` exits 0. All 437 tests,
  250/250 evaluations, builds, validated backup at
  `/var/backups/clideck-mcp/deploy-20261117T195146Z-edb50e8`, migration/grants,
  reconciliation/indexes/stats and smokes pass. Four services are active with
  NRestarts=0; the switch is at 20:47:42/43 UTC. Migration 056 restores 25,108
  spans/32 runs with zero full restored-cohort provenance mismatches. At
  20:53:17 UTC, eight executors are fresh, seven leases valid/none expired,
  44 AI runs complete, and restored evidence advances: sixteen analyzed,
  61 analyzing and 25,031 queued; one restored analysis completes. Evidence:
  `tmp/fragment-auth-initial-{health,learning,recovery,technical-chain}-20261117.json`
  and `tmp/fragment-auth-initial-live-{health,recovery}-20261117.json`.
  The initial 20:51:10 sample precedes executor startup, cleared without
  intervention by 20:51:48 (eight fresh, six leases, seventeen completions).
  Read-only baseline 20:53:17 UTC is a short acceptance, not extended soak;
  verification isolation below still requires deployment.

## 2026-11-13 19:31 UTC: Candidate publication failure resets source acquisition

- **Evidence:** `tmp/heartbeat-{health,learning,recovery,services}-20261113T1922.json`
  records health/ready passing, four active services/NRestarts=0, eight fresh
  executors, eight valid/no expired leases, capacity 8/settings v8, 449 AI
  completions in thirty minutes, and 4,268 recovered spans analyzed/published.
  Scoped confirmation artifacts `tmp/heartbeat-recovery-{failure-scope,integrity,events}-20261113T1922.json`
  identify recovery run `3960f37e-c7c8-4359-9b5b-686427799c14`, saved chunked PDF
  `a65eff5c-6848-4d7a-a360-0201ea30cdb1`, and acquisition task
  `35fe8a79-8764-405f-b358-00154c1d8d25`. Publication task
  `f0460ddd-a903-4494-9478-5978c74705d9` retried a query timeout at 16:59:03;
  redundant acquisition followed at 16:59:05. Five HTTP 403 attempts exhausted
  at 17:08:05; run cleanup failed 313 zero-attempt spans at 17:08:31.
- **Cause:** `failPipelineTask` applied its source-stage fallback `approved`
  to `candidate_publication`, a record batch that can overlap extraction. The
  scheduler then attached acquisition to the extracting run. Its terminal 403
  caused normal run cleanup to discard untouched saved evidence. An isolated
  403 is not the defect; the erroneous backward source transition is.
- **Correction:** candidate-publication failure retains its bounded task retry
  and candidate recovery behavior but leaves source lifecycle state unchanged.
  Migration 055 targets only the confirmed failed run, with guards for its
  chunked artifact, failure, absent newer version, zero attempts, no explicit
  disposition and exact bulk-cleanup timestamp. It clones eligible spans into
  a separate processing version, preserving failed history, hashes, artifact,
  locators, evidence references and published revisions. No source-access or
  publication-quality checks are relaxed; operator capacity/Pause/models remain.
- **Validation:** two actual-PostgreSQL regressions fail before the correction
  (`approved` on retry, `failed` on exhaustion) and pass after it; scheduler
  refill creates no acquisition and retains the extracting run/untouched span.
  Four recovery migration cases pass (054/055, newer-run exclusion and
  idempotence), six focused tests total. Type checks pass. Artifacts:
  `tmp/publication-state-{before,after,types}-20261113.log`.
- **Deployment/result, 20:32 UTC:** canonical clean-main Node 24 deployment of
  `58ca0aa3a6c1fc83de71c49eaa63ad03fb78c3a7` exits 0. All 432 tests and 250/250
  evaluations, builds, backup validation, migration/grants, reconciliation,
  indexes/stats, atomic switch, restart and smokes pass. Backup
  `deploy-20261113T193242Z-58ca0aa` is 13,321,514,144 bytes; the canonical
  retention keeps the current and previous application (`8d1efa3`). Services
  switch at 20:27:00 UTC, all active/NRestarts=0. At 20:31:52 UTC there are 25
  completed AI runs, five analyses, six fidelity checks, eight fresh executors
  and eight valid/no expired leases. Migration 055 created recovery run
  `cce6380d-4189-4ea1-a0e8-73910e3d4db9` with exactly 313 spans and zero
  provenance mismatches; original failed history remains. At 20:31:55 UTC,
  sixteen are reserved in one queued analysis batch and 297 remain queued.
  Capacity/settings/models/Pause behavior and worker knowledge-item UPDATE
  denial are preserved. Initial post-switch journal has no level>=40 errors.
  Exact Node/Hugging Face replays remain partial/needs_context, not closed;
  their public cross-layer/standard-HTTPS workflow gaps also remain. This
  correction does not claim to fix the original publication query timeouts.
  Evidence: `tmp/publication-state-{deploy,acceptance-summary,followup-summary}-20261113.log`,
  `tmp/publication-state-{acceptance,followup}-{health,learning,recovery}-20261113.json`,
  `tmp/publication-state-services-20261113.txt`, and
  `tmp/publication-state-{journal,profiles}-20261113.json`.
  At 20:33:21 UTC the restored run has sixteen analyzed spans, sixteen
  analyzing and 281 queued; one analysis completed and the next is running.
  Provenance mismatch count remains zero. Since switching, 48 AI runs, seven
  analyses, eight fidelity checks and one candidate publication complete,
  with eight fresh executors and seven valid/no expired leases. One bounded
  artifact rejection and one fragment-exhaustion continuation are recorded;
  the restored run remains extracting. Final evidence:
  `tmp/publication-state-final-{health,recovery,journal}-20261113.json`.
  New read-only baseline: 2026-11-13 20:31:55 UTC; this is not an extended soak.

## 2026-11-13 14:30 UTC: Fragment exhaustion correction deployed; untouched evidence restored

- Deployed `8d1efa3dae9fd51d81d18030b9e0831646e02972` from clean synchronized
  main through `ops/scripts/deploy-production.sh`, Node 24.22.1, outer exit 0.
  All 428 tests (349 root, 32 domain, 47 admin), 250/250 evaluations, type
  checks, local/Linux builds, converters, migration/grants, reconciliation,
  indexes/statistics and API/admin/MCP smokes pass. The old implementation
  fails the targeted PostgreSQL regression; seven focused tests pass after it.
- Backup `deploy-20261113T132944Z-8d1efa3`, file
  `clideck-mcp-20261113T132944Z.dump`, 13,173,074,034 bytes, passed archive and
  checksum validation. Normal copying took about 48 minutes. Canonical retention
  removed obsolete application 9020527 and the November 9 deployment backup;
  current 8d1efa3, previous 62182b8 and latest daily/deployment copies remain.
  No restart or ad hoc production mutation replaced the canonical workflow.
- Services switch at 14:24:11 UTC (worker 14:24:12); all four active,
  NRestarts=0, health/ready pass. Local Standard pool is restored by the script.
  Initial 14:27:38 UTC acceptance is startup-only: seven executors fresh, no AI
  completions yet. At 14:29:22 UTC all eight are fresh, six leases valid/none
  expired, with 41 successful AI runs, ten analyses, five fidelity checks and
  one publication since switching. One artifact rejection preserves the quality
  gate. Pipeline remains enabled/version 8/capacity 8; Luna low, Luna High
  medium/Terra medium fallback and worker item UPDATE denial are unchanged.
- Migration 054 restored exactly 338,667 spans into 284 new extracting runs.
  At 14:29:25 UTC sixteen recovered spans are analyzed, eighteen analyzing,
  32 reserved and 338,601 queued; two recovered analysis tasks have completed.
  All 1,387 untouched spans from the confirmed source are in its recovery run
  `e583f990-993e-4dbc-a9eb-504d76923316`. The bounded source/artifact/hash/ordinal
  check has zero mismatches. A full-cohort provenance aggregate exceeded the
  eight-second read-only timeout, so acceptance uses the bounded sample and
  the migration's deterministic copy/regression checks; it is not a full KB
  provenance audit. Old failed spans/runs and published revisions are retained.
- `ops/sql/learning-health.sql` and exact original/context MCP replays remain
  partial for Node/Hugging Face, with concrete incident logs, versions and
  invocation/context gaps. No original-question closure is attributed to this
  recovery. The initial fresh journal slice has no errors; the later scoped
  slice retains two MCP journal write timeouts, two Gateway Timeouts and bounded
  unsupported-answer/provenance quality rejections. These paths are not claimed
  fixed by fragment isolation.
- Follow-up at 14:32:41 UTC confirms continued progress: 88 successful AI runs,
  seventeen analyses, nine fidelity checks and three publications since switch.
  All eight executors are fresh, eight leases valid/none expired. Recovery has
  51 analyzed, 38 analyzing, 32 reserved and 338,546 queued spans, with nine
  recovered analyses and two recovered verifications complete; one recovery run
  has reached auditing, 283 remain extracting. The sampled source is still queued
  and its bounded provenance check remains clean. The aggregate reports one
  complete replay closure, without attribution to this fix; exact Node/Hugging
  Face replays remain partial. Final evidence is saved in
  `tmp/fragment-exhaustion-final-{health,learning,recovery}-20261113.json`.
- New read-only baseline: 2026-11-13 14:29:25 UTC. This short acceptance is not a
  completed extended soak. Follow recovered unattempted evidence and original
  question completion, not activity alone. Evidence:
  `tmp/fragment-exhaustion-deploy-20261113.log`,
  `tmp/fragment-exhaustion-services-acceptance-20261113.json`,
  `tmp/fragment-exhaustion-followup-health-20261113.json`,
  `tmp/fragment-exhaustion-followup-learning-20261113.json`,
  `tmp/fragment-exhaustion-followup-recovery-20261113.json` and
  `tmp/fragment-exhaustion-journal-acceptance-20261113.json`.

## 2026-11-13 13:27 UTC: Fragment exhaustion drops untouched evidence; correction prepared

- A stable source sample had 1,419 queued fragments at 07:33 UTC. At 13:18
  UTC it has 1,403 failed, 163 analyzed and 23 published fragments, with no
  live source tasks. The confirming slice shows 1,387 failed fragments with
  zero attempts, all updated at the processing run's 07:49:08 terminalization.
  Its queued continuation task failed with `FRAGMENT_ATTEMPTS_EXHAUSTED`.
  Runtime remains healthy: eight fresh executors, eight valid/no expired
  leases, capacity/settings 8/8, health/ready and four active services with
  NRestarts=0. Activity did not establish successful evidence processing.
- Cause: continuation reconciliation failed every reserved batch member and
  passed its run to the general terminal reconciler, which also failed all
  queued evidence in that run. A single fragment at ten attempts could thus
  discard unrelated, never-attempted spans. The correction fails only exhausted
  members, releases the remaining members and defers fragment-local run failure
  while evidence, tasks or candidate reviews remain. Retry bounds, leases,
  operator Pause/capacity, models, deduplication and publication checks remain.
- Migration 054 selects only latest failed runs with that failure code and
  untouched fragments whose failure timestamp matches run cleanup and whose
  disposition is absent. A separate processing version preserves old failed
  rows, source hashes/locators, artifact provenance and published revisions.
  The read-only predicate matches 284 runs / 338,667 fragments, including the
  confirmed source's 1,387 spans. It excludes attempted/dispositioned evidence
  and sources with newer processing versions. It does not create user demands.
- Validation: the mixed-batch PostgreSQL regression fails before correction
  (remaining run/item incorrectly failed) and passes after it. Seven focused
  tests cover isolated exhaustion, mixed/queued evidence, queued and leased
  reviews, unrelated fatal run failure/locking and recovery idempotency/newer
  version isolation. Canonical full checks/deployment are pending; deployed SHA
  is still `62182b8f9a1b20682ef8b3cf80011dc47010c516`. No new observation baseline
  or completed extended soak is claimed. Node/Hugging Face exact replays remain
  partial with concrete missing incident context; neither question is closed.
- Evidence: `tmp/heartbeat-health-20261113T0715.json`,
  `tmp/heartbeat-health-20261113T1317.json`,
  `tmp/heartbeat-large-source-confirmation-20261113T1317.json`,
  `tmp/fragment-recovery-scope-20261113.json`,
  `tmp/fragment-exhaustion-before-20261113.log` and
  `tmp/fragment-recovery-validation-20261113.log`.

## 2026-11-09 02:00 UTC: Fidelity claim correction deployed and advancing

- Deployed `62182b8f9a1b20682ef8b3cf80011dc47010c516` from clean, synchronized
  main through `ops/scripts/deploy-production.sh`, using Node 24.22.1. The
  complete outer script exits 0 and reports production deployment verified.
  The operator's documentation commit was retained. No ad hoc production
  mutation or restart replaced the canonical workflow.
- The correction persists the fidelity profile key and optional fallback marker
  in the first lease update, removing the second task update and its redundant
  parent-FK recheck while capacity is locked. The real PostgreSQL regression
  fails against the previous implementation and passes after correction.
  All 425 tests (346 root, 32 domain, 47 admin), 250/250 evaluations, type checks,
  local/Linux builds, converters, migrations/grants, reconciliation, indexes,
  statistics and API/admin/MCP smokes pass.
- Backup: `deploy-20261109T010250Z-62182b8`, file
  `clideck-mcp-20261109T010250Z.dump`, 12,629,481,739 bytes. Normal archive and
  checksum validation completed. Canonical retention removed the obsolete e2c4a6a
  application release and November 6 deployment backup, retaining current
  62182b8, previous application 9020527 and the latest daily/deployment backups.
  About 130 GiB remain free. Deployment log:
  `tmp/fidelity-claim-deploy-20261109.log`.
- API/admin/researcher start at 01:53:54 UTC, worker at 01:53:55; all active,
  NRestarts=0, health/ready successful. The canonical installer restores the
  local Standard launchd pool. Initial 01:57:25 UTC acceptance shows eight
  fresh executors and eight valid/no expired leases. At 01:58:48 UTC there
  are 31 successful AI completions and five completed fidelity checks. At
  01:59:26 UTC there are 44 successful AI completions, five fidelity checks,
  one candidate publication, 11 fragment analyses and four diagnoses. One
  AI artifact was rejected; quality gates remain
  enforced. Capacity/settings remain enabled/version 8/capacity 8, execution
  profiles unchanged and worker `knowledge_items` UPDATE privilege false.
- Fresh journal evidence retains one `submit_source_discovery` timeout in
  `reuseDuplicateSourcesForKnowledgeDemand`, one learning-ledger timeout and
  six `TECHNICAL_REVIEW_WITHOUT_SUPPORTED_ANSWER` warnings. No fidelity-claim
  timeout is observed. These remaining paths are not claimed fixed; successful
  claims, fidelity checks and publication establish actual progress in this
  short window, not the absence of every internal error.
- `ops/sql/learning-health.sql` and exact original/context MCP replays still
  show Node/Hugging Face partial. Their 122/72 evidence windows and concrete
  missing incident evidence remain; OS/component versions are not conflated.
  The correction does not close either original question. Evidence files:
  `tmp/fidelity-claim-acceptance-20261109.json`,
  `tmp/fidelity-claim-followup-20261109.json`,
  `tmp/fidelity-claim-final-20261109.json` and
  `tmp/fidelity-claim-journal-acceptance-20261109.json`.
- New read-only observation baseline: November 9 01:58:48 UTC. This is a short
  deployment acceptance, not a completed extended soak. Both required human-text
  processing stages were applied to the new log text; reports are saved under
  `tmp/fidelity-claim-resume-text/`.

## 2026-11-09 00:54 UTC: Fidelity claim regression passes; clean-main deploy pending

- Docker Engine `29.7.2` is available again. The old claim implementation from
  `130a9cb` fails the new concurrent fidelity/parent-demand regression with
  `canceling statement due to lock timeout`. The test runs without replacing
  tracked source files: a temporary Vitest transform loads the old module from
  an ignored file. With correction `6c3ad6d`, all 15 PostgreSQL execution,
  candidate-locking and database-resilience tests pass, under the ordinary
  migrated schema and worker/researcher grants. The disposable container is
  removed afterward. Logs: `tmp/fidelity-claim-before-20261109.log` and
  `tmp/fidelity-claim-validation-20261109.log`.
- Production is still `9020527385e8e719d69a859f7f9c548f82aee866`.
  Collection resumed on that release before this check, without this correction
  being deployed. At 00:53:25 UTC health/ready pass, four services are active
  with NRestarts=0, eight executors are fresh, seven leases are valid and none
  expired. The last 30 minutes include 529 successful AI completions, 12
  candidate publications, nine technical drafts and nine independent reviews.
  No complete original-question replay closed a demand. Node/Hugging Face still
  have 122/72 evidence windows and partial exact replays, with unchanged missing
  incident evidence. This observed progress does not establish that the claim
  defect is fixed or that the original questions have been learned.
- The Docker blocker is resolved. Canonical deployment is now blocked by
  pre-existing uncommitted operator changes in `AGENTS.md` and `README.md` on
  `main` (`4747e83`). They were preserved. The project requires a clean main
  commit for `ops/scripts/deploy-production.sh`; no deployment or production
  mutation was attempted. The code correction remains committed and pushed.
  Once the operator finishes those edits, run the canonical Node 24 deployment
  and verify real progress before starting a new read-only observation window.
  No completed extended soak or new acceptance baseline is claimed.

## 2026-11-07 12:48 UTC — Fidelity claim blocks all lanes on an unchanged parent FK

- **Evidence:** the 12:41:16 and 12:42:09 UTC read-only samples confirm no
  AI/task completions in 30 minutes, zero active/expired leases, eight stale
  executors and 1,119 queued tasks. Last AI completion/heartbeat is 08:40:26
  UTC. Pipeline enabled/settings version 8/capacity 8; all four production
  services active/NRestarts=0 and health/ready successful. The local Standard
  launchd pool and SSH tunnel remain running. Claims repeatedly fail with
  `RETRYABLE_INTERNAL_ERROR`, not Codex routing or authentication errors.
  Researcher journal has 104 `Researcher tool failed` warnings with
  `Query read timeout` in a five-minute sample. These are level 40; the
  level>=50-only journal helper initially reported zero errors and cannot be
  used alone to assess claim health.
- **Observed lock chain:** a scheduler transaction (worker PID 2347235) holds
  a `knowledge_demands` row while preparing further source/technical work.
  Researcher PID 2348722 waits for that transaction from the second
  `UPDATE pipeline_tasks SET payload = $2::jsonb WHERE id = $1`, with a tuple
  lock on `knowledge_demands` (page 120, tuple 4). It already holds the
  AI-capacity advisory lock; seven other claims wait on that lock. Earlier
  samples show the same chain with different claimant PIDs. No host disk,
  memory or IO-pressure exhaustion was observed.
- **Cause:** the fidelity claim first updates lease/status and then updates
  payload again in the same transaction. PostgreSQL checks foreign keys on a
  tuple whose xmin is the current transaction even when key values are
  unchanged, acquiring a key-share lock on the parent. This conflicts with
  the scheduler's parent `FOR UPDATE` and holds up every capacity claimant.
  The observed demand-row wait agrees with PostgreSQL 16's
  [referential-integrity implementation](https://raw.githubusercontent.com/postgres/postgres/REL_16_STABLE/src/backend/utils/adt/ri_triggers.c)
  (`RI_FKey_fk_upd_check_required`) and
  [row-lock conflict rules](https://www.postgresql.org/docs/16/explicit-locking.html).
- **Minimal correction prepared:** normalize the fidelity profile key and
  optional model-fallback marker before the first lease update, and persist
  that payload with the same update. Remove the second update. The claimed
  model/effort/settings snapshot, finite retries, leases, operator capacity,
  Pause, provenance and publication/QA requirements are unchanged.
- **Validation so far:** Node 24 `pnpm check` and 16 focused execution,
  scheduler and runtime tests pass; `git diff --check` passes. Added an actual
  PostgreSQL concurrency regression: the worker holds the referenced demand
  `FOR UPDATE` while two researcher lanes claim fidelity and unrelated work;
  both must finish before releasing the parent, with the normalized key
  persisted and one lease attempt. The database regression has **not run**.
- **Blocker/result:** Docker CLI cannot connect to
  `/Users/val/.docker/run/docker.sock`; Docker Desktop/Engine processes are
  absent (only the privileged networking helper remains). Requested that the
  user start Docker Desktop. No Docker reset, service restart, production
  mutation or deployment was performed. Live SHA remains
  `9020527385e8e719d69a859f7f9c548f82aee866`; collection is still stalled.
  After Engine is available, prove regression failure before/pass after and
  use only the canonical clean-main Node 24 deployment, followed by actual
  progress/lease checks. November 6's read-only window failed; no new baseline
  or completed extended soak is claimed. Node/Hugging Face exact replays are
  still partial; missing private incident context remains explicit.

## 2026-11-06 13:27 UTC — Publication/QA lock correction deployed and advancing

- Deployed SHA: 9020527385e8e719d69a859f7f9c548f82aee866, clean main, via
  ops/scripts/deploy-production.sh with Node 24. The complete outer script
  exits 0 and prints Production deployment verified. All 424 tests (345 root,
  32 domain, 47 admin), 250/250 evals, type checks, local/Linux builds,
  converter checks and remote API/admin/MCP smokes pass. The opposite-order
  PostgreSQL regression is included. No ad hoc deployment steps are used.
- Backup: deploy-20261106T123340Z-9020527,
  clideck-mcp-20261106T123340Z.dump, 12,419,872,165 bytes, validated through
  the normal archive/checksum gates. Canonical retention removes the obsolete
  a95b0bc release and e2c4a6a deployment backup; the previous application e2c4a6a
  and current daily/deployment archives are retained. About 131 GiB remain free.
  Full deployment log: tmp/candidate-locking-deploy-20261106.log.
- Four services start the new release at 13:22:45 UTC, active/NRestarts=0;
  health/ready pass. The script restores the local AI pool, whose launchd
  ProcessType remains Standard. At 13:26:19 UTC nine successful AI runs, three
  deep reviews, five fidelity verifications and two demand diagnoses have
  advanced. Eight executors are fresh (oldest five seconds), seven leases
  valid/none expired, enabled/version 8/capacity 8; worker knowledge-item UPDATE
  remains denied. Fresh server errors and event-constraint errors are zero.
  Evidence: tmp/candidate-locking-acceptance-20261106.json.
- Follow-up at 13:27:35 UTC: 26 completed AI runs, nine deep reviews, eight
  fidelity verifications, one publication, three fragment analyses, two
  discoveries and two technical drafts. All eight executors remain fresh;
  four leases are valid/none expired at this point, with unchanged capacity.
  No AI failure or fresh server error appears. This establishes real work
  after restart, including both corrected paths, not just live heartbeat.
  Evidence: tmp/candidate-locking-followup-20261106.json.
- Learning-health initially has four prepared user sources awaiting work after
  the long backup interval and zero complete question closures. Fragment work
  subsequently advances; the four-source backlog is not declared drained by
  this slice. Exact original Node/Hugging Face queries and contexts replay as
  partial at ca5d3c42-c9ef-4bc7-a02d-64a6795ccad7 and
  1b792eea-bd55-4233-a337-5d53e28b5f09. Node's latest evidence window remains
  unresolved/unknown because release notes do not cover its requested workflow;
  neither partial publication closes the question. OS/component versions stay
  separate and concrete incident/version context remains missing.
- Restart read-only observation at 2026-11-06 13:26:19 UTC. This is a short
  post-deployment baseline, not a completed extended soak. The correction
  addresses the seven confirmed publication-versus-fidelity row-order
  deadlocks; other historical source/demand/task locking paths and follow-up
  reconciliation timeouts are not claimed resolved by this change.

## 2026-11-06 12:31 UTC — Docker restored; publication/QA regression passes

- The ordinary heartbeat's bounded Docker socket check returns OK. No Docker
  restart/reset was performed by this run. Main is clean at bbbe515 and no
  competing deployment is running. Production is still e2c4a6a; eight executors
  are fresh, eight leases valid/none expired, capacity/version unchanged at 8.
- A fresh isolated PostgreSQL 16 database is migrated, seeded, indexed and
  granted using the existing local acceptance setup. The new concurrency test
  initially fails on duplicate fixture content hashes before locking begins;
  each fixture candidate now has its own hash. It then passes with production
  worker/researcher roles: the reverse-order audit waits on the publication's
  first row without taking its next row, both transactions finish, and an
  unrelated candidate remains writable. Publication counters and recovery
  regressions also pass: nine tests across three files. Full log:
  tmp/candidate-locking-validation-20261106.log. No remote test data is created.
- Next: commit the fixture correction/evidence, then use the complete canonical
  clean-main Node 24 deployment. This entry does not claim deployment or an
  extended soak, nor resolution of the other observed demand/source lock paths.
- Learning-health still has zero prepared sources without work and no complete
  original-question closures in the 30-minute slice. Node has 119 reviewed
  evidence windows, Hugging Face 72; release-note-only Node evidence is correctly
  rejected. Exact public replays remain partial at ca5d3c42 and 1b792eea with
  the original contexts and concrete missing incident/component evidence.

## 2026-11-05 18:33 UTC — Publication/fidelity row-order deadlock; deployment blocked

- Evidence: health/ready and four services are healthy/NRestarts=0, all eight
  executors fresh, settings enabled/version 8/capacity 8, no expired leases.
  The initial 15-minute log slice has two publication read timeouts and one
  failure-persistence timeout. The confirming slice adds another failure-write
  timeout and post-commit demand-reconciliation timeout. Publication task
  84e4b220-2efb-444d-87be-7e4361549d40 eventually completes at 18:34:42 UTC
  on attempt 3; d8064a72-9bab-46b4-acf3-84869af1c21d at 18:36:00 UTC on
  attempt 2. Both have committed candidate revisions before their final retry.
  Do not equate continued AI throughput with absence of a database defect.
- A bounded PostgreSQL log examination finds 43 deadlocks on November 5;
  seven specifically pair the publication knowledge_candidates bulk UPDATE
  with fidelity's per-candidate SELECT FOR UPDATE. The latest is 17:57:08 UTC.
  Different row orders let each transaction hold a candidate needed by the
  other. Other deadlocks involve demand/source/task rows and are outside this
  minimal correction; not every observed timeout is attributed to this pair.
- Correction: prelock affected candidate IDs in the same UUID order in final
  publication and fidelity submission, before either takes a release lock.
  Unrelated rows and all operator lanes remain concurrent. Existing task
  reservations, finite retries, model/settings snapshots, immutable revisions,
  provenance, quality decisions and release activation are unchanged. This
  follows PostgreSQL 16's documented consistent-lock-order guidance:
  https://www.postgresql.org/docs/16/explicit-locking.html#LOCKING-DEADLOCKS
- Validation: full root TypeScript check and eleven existing focused execution,
  pipeline and resilience tests pass. The new PostgreSQL regression forces a
  reversed audit batch to wait behind a publication's first row, verifies both
  batches finish, and checks an unrelated row remains writable under production
  roles. It is currently skipped, **not validated**: Docker Desktop processes
  exist, but docker version/desktop status exceed bounded eight-second checks
  and its Unix-socket /_ping returns no bytes within five seconds. No local
  PostgreSQL server executable is available. No Docker restart/reset or remote
  test data mutation was performed. The unrelated hanging docker ps probe was
  stopped; no deployment process remains.
- Deployment status: pending restoration of local Docker Engine and execution
  of the PostgreSQL regression, followed by clean-main canonical deployment
  with Node 24. Production SHA remains
  e2c4a6afd14708b636c79ff07bb756d640c26f48; local AI launchd remains Standard
  from 2b0e442. No new backup, migration, application switch or restart occurs.
  Do not claim the prepared correction is deployed or begin a new soak yet.
- Learning: Node has 118 reviewed evidence windows, Hugging Face 72. The new
  Hugging Face partial publication replays as partial at
  1b792eea-bd55-4233-a337-5d53e28b5f09; it still lacks Errno 65/Xet/standard
  HTTPS MLX download guidance and private incident/version context. Node still
  replays partial at ca5d3c42-c9ef-4bc7-a02d-64a6795ccad7. Neither original
  question is closed. Learning-health has zero prepared sources without work
  and zero complete original-question closures in the initial 30-minute slice.

## 2026-11-03 16:26 UTC — Background classification causes Codex routing timeouts

- The e2c4a6a deployment did not restore AI execution. Actual-process stderr and
  JSONL errors, captured briefly through the localhost-only Node inspector,
  show model refresh request timeouts and repeated "workspace routing discovery
  timed out", ending after about 223 seconds. The bootstrap explanation below
  was based on bsexec probes and was insufficient: a fresh production pool also
  fails, although its in-process managerpid check passes. No bootstrap-guard
  recycle occurs. The guard and its tests are removed in this correction.
- Canonical deployment of e2c4a6a passed 431 tests/250 evals, type checks,
  local/Linux builds, validated backup, migrations/grants/reconciliation/index/
  stats and remote API/admin/MCP smokes. Four services switched at 15:55:27 UTC.
  Backup: deploy-20261103T150738Z-e2c4a6a,
  clideck-mcp-20261103T150738Z.dump, 12,035,709,834 bytes. Retention removed the
  obsolete 470bff4 release and a95b0bc deployment backup; 134 GiB remain free.
  After local installation the outer deploy script exited 35 on its final public
  HTTPS health check (connection reset). Bounded read-only repeats of external
  health/ready and the standard admin smoke pass. This is not a claim that the
  outer script exited successfully or that collection recovered at that point.
- Actual-process diagnostic controls: the same minimal CLI probe launched from
  a coordinator fails both directly and via launchctl asuser; --no-daemon also
  fails in 223.458 seconds. A new two-level launchd job with the same environment,
  Node/Codex versions, arguments, schema and input succeeds in 3.366 seconds.
  The distinguishing configured property is ProcessType=Background on the real
  pool. In a paired two-level experiment changing only that classification,
  Background reproduces the real routing error and exits 1 in 222.779 seconds;
  explicit Standard exits 0 with turn.completed in 4.318 seconds.
- Scope: observed macOS 27.0.1/Darwin 27.0.0, Node 24.22.1 and Codex
  0.166.0-alpha.5.1. Apple-provided launchd.plist(5) documents resource restrictions
  for Background jobs and Standard as equivalent to omitting ProcessType. This
  experiment identifies the configuration trigger on this host; the specific OS
  resource-policy event behind the 06:07 onset remains unknown. No account,
  workspace-routing override, proxy, DNS, firewall, Tailscale or certificate
  setting is changed.
- Minimal correction: use Standard for the local user-enabled AI pool, retaining
  Background for its existing SSH tunnel. This local launchd configuration is
  applied by the documented pipeline installer from clean main; the remote
  application remains e2c4a6a because no remote application behavior changes.
  Capacity 1–8, operator Pause/settings/model snapshots, finite retries, leases,
  provenance and publication controls are unchanged. Nine focused runtime cases
  and the full TypeScript check pass. Native Background/Standard comparison is
  the relevant regression; no test merely asserting the XML string is added.
- Diagnostic cleanup: the first inspector cleanup attempted a dynamic import
  unsupported in that evaluation context and terminated one coordinator; the
  existing supervisor replaced it. Subsequent cleanup uses getBuiltinModule,
  leaves the coordinator alive and closes port 9229. This diagnostic failure is
  separate from the original routing outage. Temporary jobs and copied private
  task/output artifacts are removed after inspection.
- Configuration-only acceptance: clean main 2b0e442 is pushed and applied with
  Node 24 through the documented pipeline:pool-stop/pipeline:install-launchd
  local controls. The installed AI plist is Standard and the SSH tunnel remains
  Background. The remote application stays e2c4a6a; no remote deployment steps
  are reproduced manually. At 16:29:23 UTC ten real AI runs have completed
  since installation: six deep reviews, three user-demand diagnoses and one
  discovery. All eight executors are fresh (oldest eleven seconds), eight
  leases are valid/none expired, settings enabled/version 8/capacity 8, and
  worker knowledge-item UPDATE remains denied. Health/ready, four services
  active/NRestarts=0, and the fresh server-error slice are healthy. This is
  actual queue progression, not just live heartbeat or a successful toy prompt.
- Learning-health shows no prepared user source without work and zero complete
  original-question closures in the 30-minute window. Exact Node/Hugging Face
  replays still return partial at ca5d3c42-c9ef-4bc7-a02d-64a6795ccad7 and
  d84279a6-e30e-4c7c-a345-c63e4809614b; their known missing public guidance and
  incident/version context remain open. Restart the read-only observation window
  at 2026-11-03 16:29:23 UTC. This short acceptance is not an extended soak or
  validation of the entire knowledge base.
- Follow-up at 16:31:38 UTC confirms continuing execution: 66 completed AI runs,
  48 completed deep reviews, fifteen discoveries, three demand diagnoses, one
  fragment analysis and one candidate publication since installation. No failed
  AI run appears in this window. Eight executors are fresh (oldest 21 seconds),
  with eight valid/no expired leases and unchanged operator settings. These
  measurements establish restored task progression, not closure of the two
  original technical questions or a completed extended observation window.

## 2026-11-03 14:37 UTC — Initial bootstrap hypothesis (superseded)

The interpretation in this entry was superseded by actual-process capture and
the controlled ProcessType experiment above; its guard did not restore execution.

- Manual investigation of the collection outage: health/ready and four server
  services remain healthy/NRestarts=0, settings enabled/version 8/capacity 8,
  eight fresh executors/eight valid/no expired leases. All 54 recent AI finishes
  fail; latest success is still 06:07:07 UTC. A scoped aggregate finds 1,030
  failed runs since then, duration 222,298–224,283 ms (median 223,255.5 ms),
  and none matches the constant stderr fingerprint of the quick bsexec
  managed-preferences probe. That initial probe alone was insufficient to
  identify the actual failure boundary.
- A fresh, temporary one-shot launchd job succeeds with the installed
  codex-cli 0.166.0-alpha.5.1 and the actual executor's allowed environment.
  It also completes an unsubmitted copy of real review task
  ca98f5f9-51c5-4822-a998-e84aae69e9a7 in 6,812 ms, using the original
  gpt-6-luna/low claim, 24,985-byte payload and identical 4,155-byte schema.
  No new pipeline demand, claim or publication is submitted by these probes.
  Temporary launchd jobs and private copied task/output files are removed.
- Root-cause boundary: native bootstrap_look_up calls from the old pool's
  inherited context return 268435459 (0x10000003, MACH_SEND_INVALID_DEST in the
  installed Apple SDK) for preferences and notification services. The active
  context resolves those same services successfully. launchctl managerpid and
  managername exit 153 in the old context, but return 1/Aqua in the active
  context. DNS lookup fails only in the old context; direct TCP to
  104.18.32.47:443 succeeds in both. The two managed preference keys are absent.
  Apple-provided launchctl documentation confirms that bsexec adopts the target
  Mach bootstrap namespace, not its environment; actual environment values were
  separately copied/compared. The originating event that killed the old port is
  unknown. No Tailscale, firewall, proxy, DNS, certificate or policy change is
  justified. CliDeck MCP was consulted first for the network symptom and returned
  partial general macOS diagnostics, not a specific cause.
- Minimal correction: on macOS, the pool probes launchctl managerpid before
  runtime refresh. Only two consecutive failures with the observed numeric 153
  and exact manager-PID diagnostic establish an invalid context. It then uses
  existing graceful executor shutdown and exits 1; KeepAlive can create a fresh
  process with a live bootstrap. Healthy/non-macOS runs and unknown/timeout
  probe errors do not trigger replacement. Settings, models, Pause, capacity,
  task priority, dedupe, finite retries, leases and publication rules are intact.
- Validation: eight new detector cases plus two existing runtime-resilience
  cases pass. The real detector returns true in the old pool context and false
  in the active context. Running the corrected pool in the damaged context
  emits PIPELINE_LAUNCHD_BOOTSTRAP_INVALID and exits 1 before spawning any
  executors or requesting work. Sanitized evidence is in
  tmp/codex-runtime-{user-probe,launchd-exact,real-task}-20261103/diagnostic.json
  and the bootstrap/native probes. Canonical deployment and acceptance pending;
  this is not recovery or a new observation baseline yet.

## 2026-11-03 06:27 UTC — Background Codex execution stops despite live leases

- Initial compact slice: live a95b0bc9752d78f4ac1a863a36f4bf3ba517aa3b,
  health/ready good, four services active/NRestarts=0, eight fresh executors,
  eight valid/no expired leases, settings enabled/version 8/capacity 8. Recent
  server errors are empty. The 30-minute slice contains 172 successful AI runs,
  but its latest success is 06:07:07.310964 UTC and subsequent attempts fail.
- One confirming slice at 06:28:37 UTC shows no successful AI completion in ten
  minutes, 1,102 queued tasks, eight fresh executors and valid leases. Recent
  failures have process exit 1 and diagnostic CODEX_PROCESS_FAILED, including
  one AGENT_REPORTING_FAILED. At 06:32:05 UTC the last-success timestamp is
  unchanged: seventeen CODEX_PROCESS_FAILED and one AGENT_REPORTING_FAILED
  completions since that success, all with exit 1; eight runs remain active.
- Failure-boundary probe: the installed codex-cli 0.166.0-alpha.5.1, Node 24 and
  the pipeline's codexExecutorArguments/codexExecutorEnvironment are reused with
  a minimal JSON-output prompt, gpt-6-luna/low, read-only sandbox and tools
  disabled. In the existing pool bootstrap context (`launchctl bsexec 42688`)
  it exits 1 in 197 ms without JSONL events: thread/start cannot load
  configuration because "Failed to synchronize managed preferences (code
  -32600)". The identical probe from the active session exits 0 in 4,609 ms
  with turn.completed and no stderr. This establishes a reproducible background
  configuration-loading failure, not the underlying managed-preferences cause
  or the exact stderr of every historical failed task. It resembles October
  22's observed boundary on a newer installed runtime; no causal equivalence is
  assumed. Sanitized local evidence is in
  tmp/codex-runtime-observe-20261103/{bootstrap-diagnostic,diagnostic}.json.
- Learning-health still shows zero complete original-question closures in 30
  minutes, five technical drafts/six independent reviews, no technical publication
  in that slice, 38 empty discoveries out of 44, and zero prepared user sources
  without work. Recent task groups are demand-associated. The stable Node and
  Hugging Face demands have 117/71 evidence windows; their exact original-question
  and context replays remain partial at ca5d3c42-c9ef-4bc7-a02d-64a6795ccad7 and
  d84279a6-e30e-4c7c-a345-c63e4809614b. Reviews still withhold unsupported fetch,
  heartbeat and HTTPS/Xet guidance, and require timestamped incident evidence and
  actual component versions. These partial answers do not close either question.
- Correction/deployment: none. No demonstrated repository correction restores
  managed-preferences synchronization; background Codex configuration loading is
  the blocker. Models, capacity, Pause, authentication and management settings
  remain unchanged; no restart or redeploy was used. The October 30 read-only
  observation window fails the runtime-progress criterion. A new healthy baseline
  must follow observed execution recovery; this is not a completed extended soak.

## 2026-10-30 13:02 UTC — Discovery confuses the requested OS version with Node.js

- Initial compact slice: live 470bff4279bce34cecf13a193979353b249bdeac,
  health/ready and four services active with NRestarts=0, eight fresh executors,
  seven valid/no expired leases, settings enabled/version 8/capacity 8. In 30
  minutes 964 AI runs, 47 candidate publications, six technical drafts and six
  independent reviews completed, but no original question reached complete replay.
  There are 127 empty discoveries out of 134 and two prepared sources without
  live work. Fresh errors are nine intermittent Gateway Timeouts; no new internal
  event-constraint or publication-counter failure is present.
- One scoped confirming slice at 13:03 UTC shows the latest six discoveries for
  the two stable demands all inserted/reused no evidence. Node's 07:19 and 12:10
  results explicitly seek Node.js v27.0.1 documentation. The original question,
  canonical diagnosis and stored context identify macOS 27.0.1, not that Node
  version. The leased discovery payload has context.version and a coverage target
  version_branch but lacks the separate requested_context used by answer tasks.
- Minimal correction: reuse technicalRequestScope when leasing a technical demand,
  retaining the original question/raw context and adding normalized OS/component
  fields. Discovery instructions prohibit transferring OS versions to components;
  an unspecified component version remains unspecified. Network payloads keep their
  existing shape. No claims, models, capacity, Pause, dedupe, retries, publication
  thresholds, provenance or immutable revisions change.
- Two regression cases cover the legacy macOS version and explicit separate Node
  version. Before the correction two fail/52 pass; afterward all 73 focused
  product-feature/demand-intelligence tests pass. The network lease test also
  asserts that the technical scope is absent. Canonical Node 24 deployment passed
  423 tests (344 root, 32 domain, 47 admin), 250 evals, type checks, local/Linux
  builds, normal migration/grant/reconciliation/index/stats and API/admin/MCP
  smokes. Deployed SHA: a95b0bc9752d78f4ac1a863a36f4bf3ba517aa3b. Four services
  switched at 13:53:33 UTC; the deployer restored settings and restarted Luna.
- Validated pre-switch dump: deploy-20261030T130805Z-a95b0bc,
  clideck-mcp-20261030T130806Z.dump, 11,270,593,216 bytes, with checksum. Canonical
  retention removed the obsolete 470bff4 deployment backup and 76d2df3 release,
  retaining one daily/one deployment backup and current/previous application
  releases. Free space is 138 GiB. No manual production mutation or extra restart
  was used.
- Acceptance at 13:57:12 UTC: health/ready good, four services active/NRestarts=0,
  eight fresh executors (oldest 15 seconds), seven valid/no expired leases,
  settings enabled/version 8/capacity 8, worker knowledge-item UPDATE still denied.
  Since switching 47 AI runs completed, including one publication, seven fragment
  analyses, two verifications, 32 deep reviews, six discoveries and one diagnosis.
  Fresh post-switch error slices are empty. Discovery lease
  ac76514a-6697-42fd-9413-38ec497d5f01/settings version 8 contains normalized
  requested_context; the exact macOS/Node version cases are covered by regression.
  The two stable demands remain queued for subsequent discovery at this
  acceptance; no post-switch source-selection result is claimed for them.
- The evidence-window check shows different fragment IDs/hashes being visited,
  not proof of repeating the same leased span: Node has 112 windows and Hugging
  Face 63. Review correctly rejects unrelated Node error-reference sections and
  an Apple JavaScript-only page. This correction addresses the demonstrated
  version confusion; it does not establish that discovery now finds all missing
  guidance or remove the need for private heartbeat, traceback, version and
  timestamped network evidence. Exact public replays remain partial at
  ca5d3c42-c9ef-4bc7-a02d-64a6795ccad7 / d84279a6-e30e-4c7c-a345-c63e4809614b.
  Restart the read-only observation window at 2026-10-30 13:57:12 UTC. This is a
  short acceptance, not an extended soak or proof of complete original-question
  learning.

## 2026-10-28 09:30 UTC — Publication history recount exceeds the worker deadline

- Compact slice: live 76d2df37d7203b1a11b2f291ea8c0cf50238a4ab,
  health/ready and four services healthy with NRestarts=0, eight fresh executors,
  eight valid/no expired leases, settings enabled/version 8/capacity 8. There
  are 764 completed AI runs in 30 minutes, ten technical drafts/nine independent
  reviews and no ready user source without work. Original Node/Hugging Face
  replays remain partial with explicit incident-specific missing evidence.
- Publication is degraded despite continuing analysis/review: eleven publication
  tasks reached terminal PIPELINE_MECHANICAL_FAILURE in 30 minutes, versus 45
  completed. Initial fresh logs have 28 deterministic query timeouts; one
  confirming slice has 31 since 09:15. Task e732bf39-c611-45a7-aea9-72945850e92a
  exhausted its five attempts with a 50-candidate payload. Scoped worker stacks
  identify the UPDATE agent_runs published_revisions recount, not revision
  creation or the publication policy. No stuck expired lease was observed.
- Cause: the correlated published-candidate count has no index on its origin.
  Open-candidate and pending-Fidelity indexes cannot serve published history.
  Production EXPLAIN shows a full knowledge_candidates sequential scan for each
  matching historical agent run; the same read-only SELECT exceeds an eight-second
  server timeout without row writes or row locking. Repeated recounts can
  exceed the unchanged ten-second worker query deadline and roll back activation.
- Minimal correction: migration 053 adds a partial index on
  knowledge_candidates(pipeline_task_id) WHERE status='published'. Application
  queries, counters, immutable revisions, provenance, grants, retry bounds,
  publication validation, models, all eight lanes and operator Pause are unchanged.
- PostgreSQL 16 regression uses a 50-origin mixed publication batch, retry history,
  10,000 historical candidates and the worker role. Before the index, the recount
  discards 7,840 unrelated published rows on every origin scan (one failed/eight
  passing tests). With the migration all nine publication/search/recovery tests
  pass, without unrelated-history scans; each of 51 matching historical runs has
  the correct 160 published records and an unrelated run retains its count of 99.
  Fixtures are isolated and rolled back; production data was not changed.
- Clean-main Node 24 canonical deployment passed all 421 tests, 250 evals, type
  checks, local/Linux builds, migration 053, normal grants/reconciliation/index/
  stats and API/admin/MCP smokes. Deployed SHA:
  470bff4279bce34cecf13a193979353b249bdeac. Four services switched at
  10:22:39–59 UTC; the deployer restored settings and started the local pool.
- Validated pre-switch dump: deploy-20261028T094025Z-470bff4,
  clideck-mcp-20261028T094025Z.dump, 10,755,587,709 bytes, with checksum.
  Canonical retention removed the obsolete 76d2df3 deployment backup and bc7b416
  release. One daily/one deployment backup and current/previous releases remain;
  free space is 140 GiB. No additional storage approval was needed.
- The identical read-only production SELECT now uses
  knowledge_candidates_published_origin_idx (index-only scan), completing in
  14.957 ms for the saved 50-candidate/19-origin batch, versus the eight-second
  timeout before migration. No worker deadline was raised. Before the fix all
  50 candidates were verified and reserved, with 40 existing immutable revisions.
  At 10:25:39, 40 were published and ten deferred to deep review by ordinary
  validation; no manual retry, data edit or validation bypass was used. At
  10:28:07 all 19 historical-run counters match their actual published totals.
- Acceptance at 10:28:07 UTC: health/ready good, four services active with
  NRestarts=0, eight fresh executor heartbeats (oldest 51 seconds), seven valid/
  no expired leases, settings enabled/version 8/capacity 8, worker knowledge-item
  UPDATE still denied. Since switching 78 AI runs and seven publications completed;
  analysis, verification, independent deep review, diagnosis, discovery and one
  technical draft/independent technical review advanced. One artifact rejection
  remains subject to the existing retry bounds. Neither stable original question
  is closed by those completions.
- Exact original-question/context replays remain partial at b76b7068/d84279a6.
  Node still lacks incident timestamps, error stacks, executor/server evidence
  and project source/configuration; Hugging Face still lacks exact macOS and
  component versions, timestamped failures and read-only endpoint observations.
  Generic applicability is not evidence of the requested OS or installed component
  version. No private incident cause or complete workflow is claimed.
- A single timeout occurred at 10:25:29 in reconcilePublishedKnowledgeDemands,
  after the publication transaction had committed. Its stack is distinct from the
  corrected counter query. The confirming fresh slice from 10:25:30 through
  10:28:07 has no errors; no speculative follow-up change or extra restart was
  made. Restart the read-only observation window at 2026-10-28 10:28:12 UTC.
  This short acceptance is not a completed extended soak.

## 2026-10-27 03:24 UTC — Empty analysis sources hide prepared user evidence

- Initial compact slice: live bc7b416e6fde4f0b5c8413603208f829eebd048e,
  health/ready and four services healthy with NRestarts=0, eight fresh executors,
  eight valid/no expired leases, settings enabled/version 8/capacity 8. About
  821 AI runs completed in 30 minutes, but 307 ready user sources had no live
  work, versus 228 at October 26 21:22. There were 263 discoveries (249 empty),
  ten technical drafts and ten independent reviews, without complete closure
  of either stable original Node/Hugging Face question. Their replays remain
  partial; incident-specific versions, traces and aligned read-only evidence
  remain missing, with OS applicability separate from component versions.
- One confirming slice at 03:25:39 has 269 discoveries (252 empty) and live
  analysis/review work. Scoped logs show only intermittent GatewayTimeouts,
  without recurrence of pipeline_events_message_check. Prepared source
  95c1129b-5ad8-4dd1-8dfb-477ddb6b0212 has 453 queued/unreserved fragments
  untouched since October 19; 45f3497c-cb2f-4376-bba2-84e907166b15 has 94
  untouched since October 20. These sources have only mechanical task history.
- Cause: queueUrgentDemandWork applies its LIMIT 16 before excluding analysis
  sources with no queued, unreserved fragments. In the matching production
  selection, 15 of the first 16 sources have no available analysis fragments.
  Sources legitimately awaiting candidate review can therefore occupy this
  bounded scan indefinitely and hide prepared evidence outside ordinary source
  lanes. Keeping those sources verifying while review is pending is correct.
- Minimal correction: require an available analysis fragment before the bounded
  source selection; verification eligibility, source/task locking, reservation
  dedupe, finite retries, publication/provenance checks, models, all eight lanes
  and operator Pause remain intact. No quota, cooldown, stage cap or synthetic
  demand is introduced. Existing indexes support the predicate: the read-only
  production SELECT with EXPLAIN ANALYZE completes in 63.209 ms.
- Regression: transaction-isolated PostgreSQL 16 fixtures keep the ordinary
  source lane occupied and place zero/sixteen legitimate review-only sources
  ahead of prepared user evidence. The sixteen-source case fails before the
  correction (one failed, fifty passed); all 51 urgent-learning and technical
  demand tests pass afterward. Existing reservations and unresolved review
  candidates are preserved. Production data was not altered by these tests.
- Deployment waited for the scheduled daily backup (started 03:25:38 UTC) to
  finish successfully, without competing pg_dump processes. Clean-main Node 24
  canonical deployment passed all 420 tests, 250 evals, type checks, local/Linux
  builds, normal grants/reconciliation/index/stats and API/admin/MCP smokes.
  Deployed SHA: 76d2df37d7203b1a11b2f291ea8c0cf50238a4ab. Four services switched
  at 04:49:09–10 UTC; the deployer restored settings and the local pool.
- Validated pre-switch dump: deploy-20261027T040753Z-76d2df3,
  clideck-mcp-20261027T040753Z.dump, 10,456,705,741 bytes, with checksum.
  Canonical retention removed the obsolete bc7b416 deployment backup and f86a217
  application release. One daily/one deployment backup and current/previous
  releases remain; free space is 142 GiB. No new storage approval was needed.
- Acceptance at 04:55:17 UTC: health/ready good, four services active with
  NRestarts=0, eight fresh executor heartbeats (oldest three seconds), eight
  valid/no expired leases, settings enabled/version 8/capacity 8, worker
  knowledge-item UPDATE still denied. Since switching, 61 AI runs completed;
  two artifact rejections remain bounded by ordinary retries. Completed work
  includes eleven analyses, eight verifications and thirty-four deep reviews.
- Three of the eight prepared-source samples (21f7ca4d, 9eb48d2a, 2530beee)
  completed their first post-switch analysis by 04:54:27; candidate verification
  and subsequent batches advanced. Two further samples (daa7a5ca, 0e843e2f)
  received queued analysis. The October 19/20 examples still await work.
  The learning aggregate at 04:54:32 has 336 ready sources without live work;
  this short result proves eligibility/claim/completion progress, not durable
  backlog reduction or complete resolution of every old demand.
- Both exact original-question/context replays remain partial at unchanged public
  revisions b76b7068/d84279a6. Node still needs actual Node/Tailscale versions,
  timestamped client/server and heartbeat evidence, plus application timeout and
  retry semantics. Hugging Face still needs exact installed component versions,
  invocation/repository/revision, trace and aligned route/DNS/HTTPS observations;
  learning metadata was temporarily unavailable on its replay. No macOS or
  component version is inferred and neither question is closed by this fix.
- Five researcher-bridge heartbeat upserts timed out together at 04:53:37–40
  around pool startup. The single confirming log slice from 04:53:41 through
  04:55:17 has no new errors; no restart or speculative correction was made.
  No pipeline_events_message_check error recurred. Restart the read-only window
  at 2026-10-27 04:55:32 UTC; this acceptance is not a completed extended soak.

## 2026-10-24 09:09 UTC — Long retry event rolls back failure persistence

- Compact slice: live f86a21775b556f513606b91b6fd87199645024a9,
  health/ready good, four services active (restart counters 0/2/0/0 unchanged),
  eight fresh executors, eight valid/no expired leases, settings enabled/version
  8/capacity 8. In 30 minutes 892 AI runs completed; 32 technical drafts,
  32 independent reviews and five technical publications completed. Prepared
  user sources without work declined from 207 at 03:06 to 177. Exact Node/Hugging
  Face replays remain partial; evidence windows advanced from 85/37 to 87/39,
  with current explicit missing public and incident-specific evidence. OS and
  component versions are not inferred from each other.
- Four source-conversion tasks failed with PIPELINE_MECHANICAL_FAILURE in the
  preceding 30 minutes. One confirming slice at 09:10 and scoped worker logs
  show repeated PostgreSQL 23514 pipeline_events_message_check errors in
  failPipelineTask. Representative tasks 6e596b7f/d00ead8c contain 1,000-character
  converter failures; malformed/non-PDF input is still rejected by pdftotext.
- Cause: the bounded failure message receives the 29-character retry prefix
  after input validation. Inserting the resulting event exceeds the existing
  1,000-character constraint, rolling back the entire failure transaction and
  retaining the running lease until recovery. At attempt five the prefix is
  absent and terminal failure can persist. This is a failure-bookkeeping defect,
  not evidence that the underlying source document is valid.
- Minimal correction: bound the final display message to 1,000 PostgreSQL
  characters at recordEvent insertion. Full bounded task failure text and event
  failure-code metadata remain intact; schema constraints, source rejection,
  five-attempt retry bound, leases, settings, models and operator Pause remain
  unchanged. No source-format or publication-policy workaround is introduced.
- Validation: real PostgreSQL 16 regressions with worker-role grants reproduce
  the failure at attempts one/four before the correction (two failures, five
  passing tests); all seven recovery tests pass afterward, including terminal
  attempt five and an unchanged short message. Canonical Node 24 clean-main
  deployment passed all 418 tests, 250 evals, type checks, local/Linux builds,
  normal reconciliation/index/stats/grants and API/admin/MCP smokes.
- Deployed SHA: bc7b416e6fde4f0b5c8413603208f829eebd048e. Services switched at
  09:52:04–05 UTC; the deployer restored settings and restarted the local pool.
  Full validated pre-switch dump: deploy-20261024T091433Z-bc7b416,
  clideck-mcp-20261024T091433Z.dump, 9,820,295,998 bytes, with checksum. Automatic
  retention removed the obsolete f86a217 deployment backup and 1e62f00 release;
  current/previous releases and the one-daily/one-deployment policy are preserved.
  Free space is 145 GiB; no storage approval was needed.
- Acceptance at 09:54:01 UTC: health/ready good, four services active with
  NRestarts=0, eight fresh heartbeats (oldest five seconds), eight valid/no expired
  leases, settings enabled/version 8/capacity 8, worker knowledge-item UPDATE
  still denied. Thirteen AI runs completed since 09:53:30, including fragment
  analysis, deep review, diagnosis, discovery and two technical drafts. Both
  exact original-question/context replays remain partial at unchanged public
  revisions b76b7068/d84279a6; this does not close either question.
- At 09:54:48 UTC scoped service logs have no new error entries and zero
  pipeline_events_message_check violations. No natural failed/retried event has
  occurred after the switch yet: the maximum-length retry path is verified by
  the worker-role PostgreSQL regressions, with live recurrence still to observe.
  Restart the read-only observation window at this timestamp; do not call this
  short acceptance a completed extended soak.

## 2026-10-22 20:58 UTC — Background Codex execution blocked; no project correction established

- Initial compact slice: health/ready good, API/admin/researcher active with
  NRestarts=0, worker active with the previously observed NRestarts=1, no fresh
  error-priority service journal entries, eight fresh heartbeats and eight
  valid/no expired leases. Settings remain enabled/version 8/capacity 8. Live
  application is still f86a21775b556f513606b91b6fd87199645024a9; free space 146 GiB.
- Learning is stopped despite healthy executors: 55 failed AI runs and zero
  completions during the initial 30-minute slice; the confirming five-minute
  slice also has only CODEX_PROCESS_FAILED failures and eight active runs.
  Representative low/medium gpt-6-luna runs exit 1 after about 222–223 seconds
  with zero reported input/output tokens. At 21:17:15 UTC the preceding 30
  minutes still have 55 failures/no completions; last successful AI completion
  is 18:56:13.320010 UTC. There are 114 ready user sources without live work.
  No model circuit is open. Account limit read reports ordinary usage allowed
  and 5% weekly usage; no reset or credit operation was performed.
- Two exact original-question/context replays remain partial with unchanged
  b76b7068/d84279a6 revisions and explicit missing public/private evidence.
  Node has 85 evidence windows; Hugging Face has 37. No question is closed by
  executor heartbeats, publication counts, or the diagnostic probes.
- Controlled foreground diagnostics use the existing binary, policy arguments,
  environment allowlist, gpt-6-luna low/medium, a copied output schema and one
  already leased payload. They succeed, including the executor working folder.
  No probe claims a pipeline task, submits an artifact, creates a synthetic
  demand or changes production data. Raw task/source text and credentials are
  not retained in the diagnostic logs.
- A foreground diagnostic executed with `launchctl bsexec` in the existing
  coordinator's bootstrap context fails before inference: "Error: thread/start:
  thread/start failed: failed to load configuration: Failed to synchronize
  managed preferences (code -32600)". The default bundled CLI is
  0.163.0-alpha.10.2. The same error reproduces with the no-daemon flag and
  temporary official standalone 0.163.0 and 0.162.0 binaries. The latter were
  compatibility probes only and were not activated. The host reports no DEP/MDM
  enrollment; the standard system requirements/managed-config files and checked
  com.openai.codex managed-preference plists are absent.
- Scope and uncertainty: the bootstrap configuration failure is reproducible;
  it narrows recovery to the host/Codex runtime integration. Existing run records
  retain exit codes and diagnostic fingerprints, not the raw child error, so
  the bootstrap probe is not a verbatim capture of a failed production child.
  A specific application-code correction has not been established. Official
  [non-interactive documentation](https://learn.chatgpt.com/docs/non-interactive-mode)
  documents the controlled CLI flags and JSONL errors; official
  [managed-configuration documentation](https://learn.chatgpt.com/docs/enterprise/managed-configuration)
  confirms that managed requirements must remain effective. No policy bypass,
  alternate auth, model change, global queue blocker, Pause change or unproven
  restart was applied. Temporary standalone packages were removed after probing.
- Result: unresolved runtime/configuration blocker, not a successful correction.
  No application deployment or new soak baseline; the read-only window has
  failed the AI-completion criterion. Recover background Codex configuration
  synchronization, then verify fresh leases and actual original-question
  learning progress before claiming recovery. Keep original model settings and
  all publication/provenance checks intact.

## 2026-10-20 20:40 UTC — Empty discovery repeats delay prepared user evidence

- Health/ready and all four services are healthy (NRestarts=0); capacity remains
  8, with eight fresh executor heartbeats and eight valid/no expired leases.
  Nevertheless, 241 of 245 discoveries completed in the preceding 30 minutes
  added no sources, reused fragments or reopened candidates. Only five fragment
  analyses and two verifications completed; no real question closed. Prepared
  user sources without live work increased from 296 at 02:26 to 410 at 20:40.
  Both stable original Node/macOS and Hugging Face replays remain partial.
- One confirming snapshot at 20:40:55 shows all eight lanes doing discovery,
  while eight ready unresolved-user analyses, six verifications and sixteen deep
  reviews wait. No model circuit is open. This is distinct from the earlier
  host-sleep lease expirations, whose sampled tasks recovered without a restart.
- Cause: empty repeated discovery and prepared evidence share effective demand
  priority 160; creation time lets the older discovery backlog repeatedly win.
  Four PostgreSQL regressions reproduce analysis, verification, deep-review and
  technical-review starvation before the correction. Only the latest completed
  discovery determines progress; an older empty search does not demote a later
  productive one.
- Minimal correction: within the same demand/effective-priority tier, a search
  whose latest completed attempt added no evidence yields to other ready work.
  First searches and searches that added a source, reused fragments or reopened
  candidates retain age ordering. No stage cap, cooldown or quota is added;
  repeats still fill all eight lanes when they are the only ready work. Migration
  052 indexes latest completed discovery by demand; claims lock only their task
  row with SKIP LOCKED. Models, settings, leases, bounded retries, provenance,
  publication quality and operator Pause are unchanged.
- Validation: eight new regressions (four fail before/four already pass), all
  49 technical/urgent integration tests, full 414 tests and 250 evals pass against
  isolated PostgreSQL 16 with production grants. Canonical clean-main deployment
  repeated all ordinary gates with Node 24 and completed successfully at
  f86a21775b556f513606b91b6fd87199645024a9. Full pre-switch dump:
  deploy-20261020T204950Z-f86a217, 9,493,138,862 bytes, archive/checksum validated.
  Migration 052, grants, reconciliation/index/stats, Linux/local builds and all
  API/admin/MCP smokes passed. Services switched at 21:25:30–31 UTC; the local
  Luna pool restarted through the deployer. Automatic retention kept this one
  deployment backup and daily clideck-mcp-20261020T032202Z.dump; obsolete history
  rotated successfully. Free space remains 148 GiB; no storage approval needed.
- Acceptance at 21:28:54 UTC: settings enabled/version 8/capacity 8 unchanged,
  eight fresh heartbeats (oldest five seconds), eight valid/no expired leases,
  four services active/NRestarts=0, health/ready good, no fresh service error
  entries. Worker identity UPDATE remains denied. Nineteen AI runs completed;
  one AGENT_ARTIFACT_REJECTED run is in the existing bounded retry path.
  Post-switch completed work includes one fragment analysis, eight deep reviews,
  three technical drafts, five independent technical reviews and one candidate
  publication. Current lanes: two analyses, two verifications, two deep reviews,
  one technical draft and one technical review. The sole completed discovery
  added evidence; no completed empty repeat appears in this short window.
- Eight task IDs were sampled before deployment: two completed on the old
  version before switching and are excluded from correction evidence. All six
  still waiting at switch were claimed by the new version; five completed and
  one technical review is running attempt 2 after artifact validation rejection.
  This verifies actual evidence processing rather than heartbeat activity.
  Ready sources without live work remain 436, versus 424 immediately after pool
  startup; sustained backlog reduction is not established by this short slice.
- Exact original Node/macOS 27.0.1 and Hugging Face questions/contexts still
  replay partial with unchanged revision refs b76b7068 and d84279a6. Missing
  public capabilities and case-specific versions, invocation/error/heartbeat
  logs and aligned host/network evidence remain explicit. Neither question is
  closed. Restart read-only observation at 2026-10-20 21:28:54 UTC; this is not
  an extended soak or a validation of the whole knowledge base.

## 2026-10-19 — Automatic backup retention and learning fairness deployed

- Owner approved deletion of deploy-20261017T055739Z-266de23 and explicitly
  replaced per-copy approval with automatic removal of obsolete backups after
  a healthy deployment. The earlier requirement to preserve every daily copy
  is superseded by this retention decision; do not ask again for routine history
  rotation under this policy.
- Observed production storage: 250 GiB root filesystem, 232 GiB used and
  8.3 GiB free; /var/backups/clideck-mcp uses 157 GiB, versus PostgreSQL 51 GiB,
  application artifacts 8.7 GiB, releases 3.6 GiB and logs 1.4 GiB. Fifteen daily
  dumps from October 3–17 coexist with deployment history. Cause: independent
  14-day daily and 14-deployment retention, plus eight extra releases beyond
  current/previous; the previous retention boundary needed repeated manual
  space approvals. Abandoned deployment directories also retained a 1.3 GB
  partial dump. Host-migration snapshots account for 2.9 GiB and are preserved.
- New policy: retain one latest daily dump and the pre-switch backup belonging
  to the latest successful deployment; keep current/previous application releases
  only. Validate archive readability and checksums before rotation. Daily backup
  success rotates only daily files; deployment backup history and abandoned
  attempts rotate only after canonical smokes, pipeline-state restoration and
  atomic-link verification. A failed backup/rollout keeps earlier recovery
  points. Strict names, regular paths, symlink exclusions and running-pg_dump
  protection preserve unmanaged/migration data. Full-backup headroom and the
  2 GiB reserve remain mandatory.
- Targeted filesystem regressions cover count rotation, unreadable/corrupt new
  archives, running dump exclusion, symlinks, unmanaged snapshots and rollout
  ordering. Canonical clean-main deployment includes the previously verified
  learning-queue correction 2850ad0 and all ordinary test/build/backup gates.
- Completed: clean main 1e62f00014da18b37fc191596951bf2096a7b3b2 deployed via
  ops/scripts/deploy-production.sh with Node 24. The explicit 266de23 removal
  met ordinary headroom; all 406 tests, 250/250 evals, types, local/Linux builds,
  full backup, migrations/grants/reconciliation/index/stats, API/admin/MCP smokes
  and local pool restart passed. Targeted retention/contract tests: 32 passed.
  Switch: API/admin/researcher 19:03:14 UTC, worker 19:03:18 UTC.
- New completed backup: deploy-20261019T182647Z-1e62f00, dump 9,458,488,330 bytes
  with archive-index validation and verified checksum. After successful smokes,
  automatic retention removed fourteen older daily dump/checksum pairs, eight
  obsolete deployment directories (including the abandoned partial) and nine
  old application releases. Retained exactly this deployment backup, daily
  clideck-mcp-20261017T032238Z.dump (8,847,817,616 bytes), current 1e62f00 and
  previous 395fb50 application releases. Host-migration snapshots preserved.
  Backups use 20 GiB and releases 726 MiB. Filesystem free space increased from
  8,813,137,920 to 159,044,476,928 bytes, about 140 GiB freed; use fell to 39%.
- Acceptance at 19:05:50 UTC: health/ready good, four services active/NRestarts=0,
  eight fresh executors (oldest heartbeat five seconds), eight valid/no expired
  leases, settings enabled/version 8/capacity 8 unchanged, worker item UPDATE
  still denied. No fresh error-priority service entries since switch. Ten AI
  runs completed successfully; new claims include twelve old-priority-160
  discoveries and six urgent-priority-170 diagnoses. All six sampled priority-160
  discoveries created October 18 03:51–03:53 UTC changed from queued/attempts=0
  to attempts=1: three completed without failure and three running. This is real
  progress on previously bypassed work, not just executor activity.
- Exact Node/macOS 27.0.1 and Hugging Face replays retain their original IDs and
  return partial answers, with missing public capabilities and private incident
  context still visible. OS applicability and installed component versions are
  not inferred. Neither question is closed by this acceptance. Restart read-only
  observation at 2026-10-19 19:05:50 UTC; this short snapshot is not an extended
  soak. Routine backup rotation is now automatic; no deployment blocker remains.

## 2026-10-19 02:22 UTC — Technical refills starve older user-gap research and source work

- Health/ready good, four services active with NRestarts=0, settings enabled
  version 8/capacity 8, eight fresh executors and eight valid/no expired leases.
  This does not establish healthy learning: the last 30 minutes completed 77
  technical drafts, 78 reviews and three partial publications, but no fragment
  analysis or ordinary candidate verification/review/publication. 130 of 154
  discovery completions added no evidence, and ready sources without work grew
  to 163. Both original questions remain partial; Node evidence windows reached
  43, while Hugging Face's last completed work is still October 18 19:35 UTC.
- One repeat confirms the specific starvation. Hugging Face has a ready demand
  source_discovery task created October 17 08:00:38 UTC, available since then,
  attempts=0, priority 160 and no context hold. Active work is all priority 165:
  four focused discoveries, two technical drafts, one technical review and one
  mechanical publication. The standard ready queue includes 702 discoveries,
  17 analyses, 56 verifications and 45 reviews at 160. No fresh service errors.
- Cause: a continuously replenished 165 technical/focused-discovery tier always
  precedes other real user learning at 160. An unconditional preference for
  source-bound tasks before task age can also bypass an older discovery after
  priorities are equal. This strands public research even though private incident
  requirements remain correctly visible; it is not an operator Pause or missing
  executor capacity.
- Minimal correction: AI and mechanical claims treat historical demand-stage
  priority 165 at the ordinary user-gap tier 160, then order ready work by age.
  Source-bound work keeps its former preference only for equal-age ties. Initial
  diagnosis urgency 170 and user-gap precedence over background work remain.
  Persisted task metadata, active leases/model snapshots, available_at, dedupe,
  finite attempts, operator-selected 1–8 lanes and Pause are unchanged; no new
  quotas, cooldowns, stage caps or global serial execution were introduced.
- Actual PostgreSQL regressions reproduce all five failures on old code: older
  discovery, analysis, verification, review and acquisition lose to new technical
  refills/publication. Corrected code passes all 41 technical/urgent tests,
  including legacy simultaneous-source behavior, Pause, profile selection and
  background priority. Types, all 399 tests and 250/250 evals pass on a fresh
  migrated/seeded/indexed PostgreSQL 16 fixture with production grants.
  Deployment remains required before declaring the starvation corrected live.
  Correction is committed and pushed as 2850ad0 on main.
- Production remains 395fb500cb735cd8c4a8a7da1eefb0ced1eebe93; no runtime change
  or restart was performed during diagnosis. The read-only window must restart
  after deploying this correction; prior healthy executor snapshots do not prove
  progress on the stranded questions.
- Canonical deploy of clean main with Node 24 and no cleanup selection passed
  sudo authorization but stopped at backup preflight: 8,638,193,664 available
  bytes versus 16,170,547,032 required, BACKUP_INSUFFICIENT_FREE_SPACE, exit 1.
  No backup, migration, grant, switch or restart was attempted. Prior explicitly
  approved cleanup lists have already been consumed and must not be reused.
- Proposed new explicit cleanup: only deploy-20261017T055739Z-266de23,
  8,867,244,281 bytes (about 8.3 GiB). Its completed dump exists and it is outside
  the newest-two protection; current available space plus it meets the ordinary
  headroom check. Preserve every daily copy, October 9, the other October 17
  copy deploy-20261017T072848Z-6a81c23, and both October 18 copies d9bf099/395fb50.
  This is a new retention decision requiring approval, not covered by any
  previous September 30/October 1 cleanup consent. No extra history was deleted.
  Once approved, use only the canonical script with that exact list and all
  normal gates. Verify claims/progress of old queued user-gap work after switch,
  retain original-question/OS/component context and restart read-only observation.

## 2026-10-18 22:24 UTC — Existing-item publication confirmed in production

- One compact read-only check on deployed 395fb500cb735cd8c4a8a7da1eefb0ced1eebe93:
  health/ready good, all four services active with NRestarts=0, settings enabled
  version 8/capacity 8, eight executor heartbeats under 14 seconds, three valid
  leases and zero expired. No error-priority service entries in the last 15 minutes.
- The previously pending live acceptance is now satisfied without synthetic
  demands or manual task resets. Four technical publications completed against
  existing items: demand 6087cfd2-8d31-4075-ab05-ab257794a21e appended revisions
  2, 3 and 4 at 22:13:12, 22:14:16 and 22:16:05 UTC; demand
  e6b5a6a4-c77b-4ca6-8276-62a2e8946ff9 appended revision 2 at 22:23:40 UTC.
  Worker still lacks UPDATE on knowledge_items; no technical publication task
  failed since the switch. This exercises the corrected existing-item path.
- Since 21:55:33 UTC, 607 AI runs, 97 technical drafts and 97 independent reviews
  completed; four technical and 29 ordinary candidate publications completed.
  Retained validation rejected 34 artifacts; one historical run expired, with
  no currently expired leases. All aggregated work uses the demand queue;
  84/127 discoveries added no new evidence, while 44 acquisitions and 41 source
  conversions/chunkings completed. These counts do not establish full answers.
- Exact original-question/context replays retain both cohort IDs and needs_context.
  Node/Tailscale remains unknown for macOS 27.0.1, with the macOS 27 workflow only
  an example; evidence windows advanced from 21 to 25 and source processing is
  current. Hugging Face remains partial at revision cfdd2c81-78a7-4303-823c-bc59d698bd20,
  with HTTPS/Xet and incident-diagnostic gaps plus the same missing private data.
  Neither cohort is closed. The learning aggregate has one complete closure in
  30 minutes elsewhere; do not attribute it to these two questions.
- No runtime code, settings, grants, task attempts or deployment changed during
  this check. The read-only window remains based at 21:56:47 UTC; this roughly
  half-hour observation is not a completed extended soak.

## 2026-10-18 21:59 UTC — Publication correction deployed; short acceptance

- Clean main 395fb500cb735cd8c4a8a7da1eefb0ced1eebe93 deployed through the
  canonical script with Node 24, including 0ef99f0's per-key publication lock
  and the local test-database readiness correction below. All 394 tests,
  250/250 evals, types, local/Linux builds, full backup, migrations/grants,
  reconciliation/index/stats, atomic switch and ordinary smokes passed.
  The script restarted the local Luna pool on this SHA; readlink confirms it.
- The approved 1806409/aaa1b68/cbcd30a directories are absent. October 9,
  both October 17 copies and October 18 d9bf099 are verified present; daily
  copies were outside the cleanup selection. New backup:
  deploy-20261018T212118Z-395fb50, 9,348,708,923-byte completed dump and
  157-byte checksum file, no partial file. About 8.55 GiB remain free.
  This resolves the capacity approval below; do not reuse the consumed list.
- API/worker/admin/researcher active since 21:55:33 UTC, NRestarts=0;
  health/ready good. At 21:59:17 UTC all eight executor heartbeats are under
  30 seconds old, seven leases valid and none expired. Settings remain enabled,
  version 8/capacity 8; no models, operator choices, Pause or task retry limits
  were changed. Worker still has no UPDATE privilege on knowledge_items.
- Since service switch, 75 AI runs completed, two artifacts were rejected by
  retained validation checks, two ordinary candidates published, ten technical
  drafts and ten independent technical reviews completed. Those reviews did
  not approve a candidate; no technical publication was queued/completed in
  this short window, so the existing-item production path is not yet observed.
  The reproduced permission failure is fixed in code and covered by actual-role
  repeat/revision/concurrency regressions. No fresh error-priority service
  journal entries appeared in the first post-switch read. Preserve the live
  repeat-publication acceptance as a follow-up; do not force an approval or
  reset exhausted task attempts just to demonstrate publication.
- Exact original-question replays succeeded through MCP with the same cohort
  IDs and unchanged contexts. Hugging Face is partial with public revision
  cfdd2c81-78a7-4303-823c-bc59d698bd20, "Download selected Hugging Face repository
  files". It supports documented CLI/Python file selection and dry-run usage,
  not HTTPS-only/Xet bypass or macOS Errno 65 diagnosis. Installed client versions,
  timestamped errors and the precise repository/invocation remain required.
- Node/Tailscale exact replay is unknown for macOS 27.0.1. The macOS 27 workflow
  abffed09-0ad6-43db-949a-c6e7b96fe1c7 is returned only as a separate example,
  without inferring applicability to the patch version or component semantics.
  Timestamped Node errors/configuration, executor heartbeat logs/timeouts,
  sleep/wake/network evidence, Tailscale/service logs and exact component
  versions remain visible via needs_context=true. Both demands stay open;
  a partial public document is not complete original-question learning.
- Read-only observation restarts at 21:56:47 UTC after fresh executors returned.
  This is a short post-deployment baseline, not a completed extended soak.
  Canonical output: tmp/publication-lock-deploy-retry.log; repeat-publication
  acceptance: tmp/publication-lock-acceptance.sql with acceptance_since set to
  2026-10-18T21:55:33Z. Future routine checks must track reviewed publication,
  unseen relevant evidence and exact closure rather than agent/database growth.

## 2026-10-18 21:17 UTC — Approved cleanup completed; local preflight readiness race corrected

- The user approved precisely deploy-20260930T230659Z-1806409,
  deploy-20260930T234029Z-aaa1b68 and deploy-20261001T023833Z-cbcd30a.
  Canonical deployment of clean main 571878b removed these three only and measured
  18,417,426,432 available bytes versus 16,131,478,760 required. The capacity
  approval below is resolved; do not reuse this already-consumed cleanup list.
- Types passed, but local test-role creation hit a missing PostgreSQL socket.
  No production dump, migration, switch or restart occurred. Cause: the official
  image starts a temporary socket-only initialization server, which made the
  old socket pg_isready gate succeed before initialization shutdown/restart.
  The [official image entrypoint](https://github.com/docker-library/postgres/blob/master/docker-entrypoint.sh)
  explicitly starts that temporary server with listen_addresses empty.
- Minimal deployment correction: both readiness probes require 127.0.0.1 TCP.
  A controlled PostgreSQL 16 container with a delayed init script reproduces
  socket-ready/TCP-not-ready; the TCP gate waits until initialization completes
  and immediate role creation then succeeds. Shell syntax and all 18 deployment
  contract tests pass. The normal deploy, with no further cleanup selection,
  will rerun every ordinary gate before applying the publication correction.

## 2026-10-18 20:25 UTC — Existing technical item publication fails under worker permissions

- Compact check: health/ready good, four services active with NRestarts=0,
  settings version 8/capacity 8 unchanged, eight fresh executors, eight valid
  leases and zero expired. All recent work is in the demand queue: 159 technical
  drafts, 168 reviews, eight technical publications and 48 discoveries completed
  in 30 minutes; no complete original-question closures. Node is processing a
  subsequent evidence window; Hugging Face remains unresolved with explicit
  source insufficiency and private timestamped traceback/version/invocation gaps.
  Connected MCP calls failed in this monitor's transport, so no new public query
  replay or MCP guidance is claimed; production SQL provides this state evidence.
- A separate runtime aggregate exposed 12 failed technical publication tasks in
  the same interval. One repeat and short worker logs confirm PostgreSQL 42501,
  permission denied for table knowledge_items, in createDomainKnowledgeRevision.
  Successful first publications had hidden the existing-item path: its SELECT
  FOR UPDATE requires UPDATE on at least one column, while the production worker
  intentionally has only SELECT/INSERT on item identity. See the official
  [PostgreSQL privilege rule](https://www.postgresql.org/docs/16/ddl-priv.html).
- Minimal code correction: acquire a transaction advisory lock per stable key
  before item insertion/reuse and revision allocation; remove the existing-item
  FOR UPDATE. This preserves deduplication and serial revision numbers without
  granting identity mutation or restricting unrelated keys/operator lanes.
  Existing revisions, provenance, independent review and finite task attempts
  remain unchanged. [PostgreSQL advisory locks](https://www.postgresql.org/docs/16/explicit-locking.html#ADVISORY-LOCKS)
  release with the publication transaction.
- Regression on isolated PostgreSQL 16 with actual production grants: the old
  code fails both repeat-publication and existing-item revision tests with the
  observed permission error. Corrected tests verify retry reuse, unchanged prior
  revision and appended revision 2; concurrent workers serialize only the same
  key, allow an unrelated publication and release the lock on rollback. Types,
  all 394 tests and 250/250 evals pass on a freshly migrated/seeded/indexed local
  fixture with the production grant matrix. Deployment remains pending below.
  Correction is committed/pushed as 0ef99f0; no branches/worktrees/PRs were created.
- Production is still d9bf09952ef48799d6a958f6aeb5d8edf4cd9758; this is a new
  failed observation, not a clean extended soak. Read-only capacity check found
  7,962,902,528 available bytes; the largest completed dump implies a canonical
  requirement of 16,131,478,760 bytes. No other deploy/dump is running. Additional
  historical backup deletion requires a new exact approval; the previously
  approved three copies are already gone and cannot supply capacity again.
- Clean-main canonical deployment was attempted with Node 24 and no cleanup
  selection. Sudo authorization passed; backup preflight stopped before rollout:
  8,002,711,552 available bytes versus 16,131,478,760 required, exit 1 with
  BACKUP_INSUFFICIENT_FREE_SPACE. No dump, grants, switch or production restart
  was performed. Existing publication failures remain until deployment.
- A new exact cleanup proposal is awaiting approval: the three oldest remaining
  completed deployment copies, deploy-20260930T230659Z-1806409 (3,393,877,879
  bytes), deploy-20260930T234029Z-aaa1b68 (3,396,338,946 bytes), and
  deploy-20261001T023833Z-cbcd30a (3,412,932,192 bytes). Total 10,203,149,017
  bytes, about 9.5 GiB; enough for current headroom. Preserve all daily copies,
  October 9, both October 17 copies and the fresh October 18 copy. No additional
  completed history has been deleted. After approval use only the canonical
  script with this exact list and all ordinary gates; then measure real
  publication/revision progress and restart the read-only observation window.

## 2026-10-18 19:24 UTC — Learning follow-up deployed after approved backup cleanup

- The user approved the three-copy proposal below. The canonical deploy script
  removed only deploy-20260930T214235Z-56fb9fe, deploy-20260930T220949Z-7c58632
  and deploy-20260930T224350Z-7be2bfd (10,092,649,806 bytes total). Read-only
  verification confirms those three absent; October 9 and both October 17 deploy
  copies remain, as do daily copies. The earlier pending approvals/capacity notes
  below are superseded. Preflight measured 17,385,222,144 available bytes against
  15,459,281,486 required; no reserve/headroom check was bypassed.
- Clean main d9bf09952ef48799d6a958f6aeb5d8edf4cd9758 was deployed only through
  ops/scripts/deploy-production.sh with Node 24 and the exact approved list.
  All 392 tests and 250/250 evals, type checks, builds, backup, migration 051,
  grants, reconciliation/index/stats, atomic switch and ordinary smokes passed.
  The completed backup is deploy-20261018T183316Z-d9bf099, with a 9,322,663,408-byte
  dump and checksum, no partial file. The script restarted the local Luna pool;
  the current release symlink confirms this SHA. About 7.6 GiB remain free.
- Root causes/corrections: b82d3cb makes provider-supported metadata constraints
  task-specific literals/enums and returns safe actionable artifact feedback;
  2a79bbd separates private context requirements from unfinished public research.
  Migration 051 resumes existing mixed gaps while retaining private requirements,
  finite attempts, leases and immutable revisions. Detailed evidence and focused
  regressions are in the two October 17 entries below. No provenance, independent
  review or complete-original-question closure check was relaxed.
- Post-switch health/ready are good, API/worker/admin/researcher active with
  NRestarts=0. At 19:24:03 UTC settings remain enabled/version 8/capacity 8,
  all eight executor heartbeats are under 30 seconds old, eight leases valid,
  none expired. Luna low, Luna High medium and the configured High fallback
  remain unchanged. Since 19:09:30 UTC, 116 AI runs completed successfully;
  completed work includes 62 technical drafts, 40 independent reviews, two
  technical publications, 13 discovery/acquisition/conversion/chunking tasks
  each and one diagnosis. Complete original-question closures remain zero;
  activity and partial publications do not establish complete learning.
- Node/Tailscale cohort 7ddc8291-bf44-4f8e-80b2-4fd62a991638 completed draft,
  independent review and publication at 19:20:56 UTC. Replaying the exact original
  question with its original Apple/macOS 27.0.1/diagnostic/zsh context returned
  answer_status=partial and revision 16bea534-7b6b-4872-9a37-fe2017388369,
  "Collecting macOS Console evidence for transient failures". Only Apple's
  documented Console collection steps are supported; this does not establish
  Node/executor/Tailscale behavior or the incident cause. The demand remains open
  with replay_status=partial and another technical draft queued. needs_context
  stays true: incident times, redacted Node errors and targets, heartbeat/lease
  and server logs, sleep/wake and contemporaneous Tailscale/interface evidence,
  exact Node/Tailscale versions and relevant application configuration/code.
- Hugging Face cohort ae85265e-9d39-4024-ab60-66e6b13277bb retains its exact
  question/macOS/normal/zsh context. Its first post-switch draft exhausted five
  bounded attempts at 19:19:14 UTC on a nonliteral provenance quotation; the
  strict check correctly rejected it. A next unseen evidence window was queued
  immediately and is running at 19:23:38 UTC. Exact public replay still returns
  unknown, same demand ID and needs_context=true. Needed private evidence remains
  the redacted timestamped traceback, exact MLX Whisper repository/invocation,
  installed huggingface_hub/hf_xet versions and contemporaneous route observations.
  Neither cohort was replaced by a synthetic demand or marked complete.
- Read-only observation restarted at 19:10:19 UTC. These are short acceptance
  observations, not a completed extended soak. Canonical output is retained
  locally in tmp/learning-followup-deploy.log; subsequent regular checks should
  measure source/evidence progress and exact question closure, not database size.

## 2026-10-18 12:15 UTC — Earlier two-backup capacity proposal is insufficient

- Health/ready and four services remain good; eight fresh executors, eight valid
  and zero expired leases, unchanged settings 8/capacity 8. Both original cohort
  requests remain partial under the already documented, not-yet-deployed fixes.
- Root filesystem is 98% used. Compact snapshot showed 6.3 GiB available; one
  repeat showed 7,437,971,456 bytes (about 6.9 GiB), with no pg_dump running.
  Even the repeat's larger value plus the previously proposed two historical
  copies cannot meet the canonical approximately 14.4-GiB preflight requirement.
  Do not run a dump or bypass the reserve/headroom check.
- The unanswered two-copy approval proposal is superseded by this explicit
  three-copy proposal: deploy-20260930T214235Z-56fb9fe (3,357,400,713 bytes),
  deploy-20260930T220949Z-7c58632 (3,358,089,976 bytes), and
  deploy-20260930T224350Z-7be2bfd (3,377,159,117 bytes). Total 10,092,649,806
  bytes, about 9.4 GiB. All daily copies, October 9 and the two freshest October
  17 completed deploy copies remain protected. These exact files exist; the two
  newest completed deploy copies are still 266de23 and 6a81c23.
- Approval for this additional history deletion is still required; the earlier
  human approval covered only the already removed first three September 30
  copies. No additional backup deletion or production mutation was performed.
  After approval recheck current capacity and deploy clean main only through
  the canonical script with the exact approved list; run all ordinary gates.

## 2026-10-17 10:04 UTC — Private evidence hold also blocked public research

- Compact production snapshot: health/ready good, API/worker/admin/researcher
  active with NRestarts=0, eight fresh executor heartbeats, eight valid leases,
  zero expired, settings version 8/capacity 8 unchanged. No fresh journal errors.
  Technical work reached 52 drafts, 42 independent reviews and three publications;
  zero complete original-question closures in the last 30 minutes. These counts
  do not establish complete learning for the monitored two questions.
- Both original cohort IDs are now partial/unresolved with CONTEXT_REQUIRED.
  One repeat read confirmed that each latest rejected review still names missing
  public capabilities and explicit official-document searches, alongside private
  incident evidence. Node/Tailscale needs runtime/error/heartbeat/sleep evidence;
  Hugging Face needs the exact invocation/repository, installed client versions,
  timestamped traceback and contemporaneous route observations. Do not invent
  a case-specific causal answer or silently drop those requirements.
- Cause: recordTechnicalGap classified every nonempty missing_context as a total
  hold. Both synthesis and discovery exclude CONTEXT_REQUIRED, so missing private
  logs prevented researching the independent public documentation gaps too.
- Minimal correction: retain TECHNICAL_EVIDENCE_INCOMPLETE while both public
  missing capabilities and next_searches remain; CONTEXT_REQUIRED still stops
  work when only private context remains. Public learning status derives
  needs_context from retained review evidence independently, so the private
  requirements remain visible while useful public work continues. Prompts put
  public official-document searches in next_searches and private data in
  missing_context. Migration 051 reclassifies existing latest reviewed mixed
  holds only; it does not reset task attempts, leases or immutable revisions.
- Regression: the mixed-gap test fails on prior main because no focused discovery
  task is queued. Corrected code passes all 34 technical/urgent PostgreSQL tests,
  including private-only standby and migration preservation of task/lease state.
  Type checks pass. Production remains 6a81c23; this correction joins the pending
  metadata follow-up. About 8.6 GiB free; the existing request to remove precisely
  56fb9fe/7c58632 completed historical backups is still awaiting user approval.
  No additional backup deletion, deployment or production mutation was performed.

## 2026-10-17 — Provider schema omitted technical metadata constraints

- Canonical deployment `6a81c23adca8a8502bf1c5fbc8a3fc909ae570d8` completed
  at 08:00 UTC: 387 tests and 250 evals passed; backup completed in
  `deploy-20261017T072848Z-6a81c23` (8,874,531,892 bytes), migrations 049/050,
  grants, index, switch and smokes succeeded. Only the three approved September
  30 copies were removed. API/ready and all four services healthy, NRestarts=0;
  settings version 8/capacity 8 unchanged, eight fresh executors, zero expired
  leases. Both original cohort requests retained their IDs and started synthesis.
  The numeric 802.1X diagnosis completed successfully at 08:00:55 UTC.
  Read-only observation restarted at 08:01:15 UTC; this short baseline is not
  an extended soak. At 08:06 UTC neither original cohort request has a published
  exact answer; do not report their learning complete.
  Follow-up code is pushed as `b82d3cb922d86c7b28d77d2e0616c385f9842b13`.
  Explicit cleanup approval is pending for `deploy-20260930T214235Z-56fb9fe`
  (3,357,400,713 bytes) and `deploy-20260930T220949Z-7c58632`
  (3,358,089,976 bytes), about 6.25 GiB combined. Keep all daily backups,
  October 9 and both fresh October 17 completed copies. No additional historical
  copy has been removed. Type checks and all 13 focused metadata/backup tests pass.
- Fresh artifacts repeatedly failed on question-key regex, capability length
  and ISO verification dates, including third attempts on two tasks. Cause:
  the provider-supported JSON Schema conversion deliberately drops regex,
  length and date-format keywords. The generated schema therefore failed to
  communicate these metadata constraints even though server validation retained
  them. Natural-language capability labels also cannot establish exact coverage.
- Correction: generate task-specific literal question keys and verification
  dates, and capability enums containing the leased required identifiers. These
  keywords survive the provider conversion. Keep server hash/quote checks,
  exact binding, independent review and completeness checks. Prompt clarifies
  identifiers versus explanation. Version the synthesis policy so already
  consumed v1 windows can be reconsidered under the corrected contract; finite
  task attempts and active leases are unchanged.
- Additional observed rejection: leased URL/hash matched but the generated quote
  was a paraphrase. The common prompt requested original writing without a clear
  citation exception. Clarify short contiguous literal provenance quotations.
  Keep the quote check strict. Restricted submission now reports allowlisted
  technical validation errors without private details instead of generic
  INTERNAL_ERROR; they no longer masquerade as upstream model failures.
- Targeted regression covers the actual normalized provider schema, wrong key,
  long prose capability and invalid date rejection, plus unchanged rejection of
  fabricated source hashes. Corrective follow-up deployment pending capacity:
  latest backup retained, about 8.7 GiB free versus 14.4 GiB canonical headroom.
  Do not bypass this check or delete more history without explicit approval.

## 2026-10-17 — Numeric standard identifier rejected every diagnosis retry

- Fresh post-recovery failures repeatedly affected demand `0756fac1-ba1d-47d9-810b-9da1d634236b`:
  `subquestions.5.capability` failed the strict letter-first identifier pattern.
  Its original campus/security question includes `802.1X`. Existing normalizer
  converts punctuation but leaves `802-1x` numeric-first, causing each otherwise
  valid diagnosis artifact to be rejected and retried.
- Prefix only numeric-first capability identifiers with `cap-`, retaining the
  original label/search terms and applying the same conversion to missing-capability
  references. The strict schema, topic identity, source policy and models remain.
  Regression covers `802.1X`/`802_1x` matching to `cap-802-1x`; canonical gates pending.

## 2026-10-17 — Technical request scope and relevant-evidence follow-up

- A focused regression reproduced a new exact-cache collision: the same question
  on Intel/M1 or normal/recovery shared a completion binding because the first
  technical mapper retained only public pack dimensions. The raw request
  constraints must remain available to the reviewer and in the private exact key,
  without inventing public hardware applicability or conflating OS/library versions.
- Retain bounded vendor/model/mode/architecture/execution-environment constraints
  privately in intake, lease snapshots and exact lookup; normal/absent mode and
  placeholder vendor normalize consistently with existing legacy requests. Related
  searches still use the typed documented context. Explicitly mismatched related
  OS/component versions appear as examples, never complete request answers.
- A controlled PostgreSQL regression with 18 unrelated documents and a relevant
  document showed that ordering document UUIDs could exclude the relevant evidence
  from the first 16-span window. Rank matches to original-question terms within
  and across documents while preserving a diverse, bounded evidence window.
  When a partial review requests focused searches, materialize those searches
  alongside further retained-evidence work at the same 165 priority; FIFO can
  advance missing documentation instead of consuming unrelated bulk facts first.
  No global cap, quota, cooldown or source reservation changes.
- Old reviewed completion bindings are requeued by migration 050 for the corrected
  scope. No public revision rewrite or cancellation of fresh leases. Changed task
  snapshots supersede normally through the submission guard.
- Regression evidence: ignored old/new scope probe reproduces the collision on
  initial code and distinguishes constraints on the correction. Draft integration
  tests run via local aliases against disposable PostgreSQL, leaving the current
  clean deployment source unchanged. Record final tests/deployed SHA/real-cohort
  outcomes after the follow-up canonical deployment.

- Additional verified fixes: retain every diagnosis capability (up to 24 rather
  than silently truncating to 20); keep short public phrases present in trusted
  source quotes while rejecting private echoes; share intake's existing strict
  redaction when computing repeat-query bindings. Old large UTF-8 fragments use
  byte-safe spans so retained citations leave capacity for new evidence.
- Current validation: Node 24 type checks/domain conformance pass; 32 real-role
  technical/urgent DB regressions and five backup guard regressions pass. Final
  full canonical gates remain required.

## 2026-10-17 — Backup exhausted production disk before application switch

- At 07:12:26 UTC PostgreSQL checkpointer PANIC: could not write
  `pg_logical/replorigin_checkpoint.tmp`, `No space left on device`. Repeated
  recovery checkpoints failed for the same reason. Root filesystem 250 GiB was
  100% full; `/var/backups/clideck-mcp` occupied 168 GiB. The failed deployment's
  own incomplete archive was 8,399,166,568 bytes in
  `deploy-20261017T064517Z-c7b573e`. `pg_dump` then reported SSL EOF while copying
  `source_fragments`; this was a disk failure, not evidence of a network outage.
  MCP was unavailable; PostgreSQL 16's official disk-full documentation confirms
  this failure mode: https://www.postgresql.org/docs/16/disk-full.html.
- Clean-main candidate `c7b573e56e8bf3de697c532fa679daf42e5a967e` passed 374
  tests, 250 evals and Linux build but never reached migration/switch. Production
  remains `266de23`. The canonical cleanup restored the local executor pool.
- Cause: backup had neither capacity preflight nor a free-space reserve; failed
  archives were retained. Correct the canonical flow, not database state by hand.
  New preflight may remove only an explicitly selected failed SHA's incomplete
  dump, never completed or unrelated backups. Require estimated dump headroom
  plus a 2-GiB database reserve; the backup monitors free space, terminates only
  its own dump and cleans its partial on failure. Deploy uses the tested candidate
  backup helper so the guard applies to this first corrected deployment.
- Recovery at 07:18 UTC: canonical preflight on clean/pushed `54b8384` with
  `CLIDECK_MCP_CLEANUP_FAILED_BACKUP_SHA=c7b573e56e8bf3de697c532fa679daf42e5a967e`
  removed only that failed incomplete archive. PostgreSQL recovered and readiness
  returned `ready` without manual SQL/service restart. Available 8,229,412,864
  bytes; required headroom 15,448,350,069 bytes. Preflight correctly stopped before
  a new dump/migration/switch. Production remains `266de23`.
- Completed backups remain untouched. Prepared an explicit opt-in canonical
  cleanup list for three historical September 30 deployment backups, preserving
  the newest two completed deploy copies and all daily copies. Exact targets:
  `deploy-20260930T052121Z-04ddae1` (3,347,372,269 bytes),
  `deploy-20260930T201539Z-ed4ae50` (3,355,319,065 bytes),
  `deploy-20260930T211222Z-7bc9125` (3,356,557,867 bytes).
  Their combined size is about 9.4 GiB. This irreversible historical cleanup
  was explicitly approved by the user at 07:23 UTC for these three targets only.
  The first approved attempt stopped before deletion: SSH dropped an empty optional
  SHA argument and shifted the CSV into its slot. Quote the remote command arguments,
  including empty slots; a regression exercises the canonical preflight across a
  shell boundary. No historical target was removed before this correction. The deployment will rerun every ordinary gate after capacity
  is available. New helper tests cover approved exact lists and protection of
  the newest two backups. No password storage or ad hoc production changes.
- Verification at 07:21 UTC: all 385 tests and 250/250 evals pass on disposable
  PostgreSQL 16; type checks and domain conformance pass. Live old release is
  enabled at capacity 8/settings version 8 with unchanged models, eight fresh
  executor heartbeats, eight valid/zero expired leases and 98 successful AI runs
  since 07:18. Some bounded artifact rejections remain; this short recovery
  baseline is not an extended soak or proof of original-question closure.

## 2026-10-17 — Technical questions lost between publication and exact retrieval

- Confirmed on the real Hugging Face demand: 2,628 published revisions had neither
  vendor nor network OS catalog IDs. macOS itself was absent from that catalog.
  Publication therefore omitted applicability rows, and exact network search
  could not return those facts as a complete answer. Generic priority changes
  cannot fix this. The user selected working technical scope: macOS/Linux,
  Node/Python, tools and APIs. Old published revisions remain immutable.
- Correction: scaffolded/validated `technical-operations` Domain Kit pack with
  independent OS and component versions. Conservative legacy routing preserves
  explicit network hardware/protocol handling. Source-backed answers use a
  private exact-question ledger and separate public, generalised knowledge.
  Retained official documents feed bounded 16-span/64-KiB question synthesis,
  independent Luna High review, then ordinary core publication/release activation.
  Both AI stages have priority 165 above bulk demand extraction/discovery (160);
  all operator-enabled lanes can learn different gaps. Models/settings/Pause,
  transactional leases, ordinary finite retries and source reservations persist.
- Deepening advances unseen source spans and retains cited prior evidence.
  Per-window evidence fingerprints prevent unchanged work loops. Missing public
  evidence returns focused search hints. Missing private code/logs/versions stays
  explicit across repeat queries; feedback invalidates the old exact-answer
  binding, including reports without revision refs. Stale in-flight snapshots
  cannot publish/close a changed question. Partial publication never closes it.
  Original questions/requested environment and private identifiers are not public
  payload fields; citations are rebound to trusted task bytes/hashes/URLs.
- Compatibility: three explicit task types keep rollback executors from consuming
  differently shaped publication tasks. Migration reclassifies unresolved macOS
  and clear software requests, including the two audited IDs, without rewriting
  published facts or resetting fragment attempts. New column-specific API ledger
  reads and worker/researcher grants are exercised with the actual DB roles.
  Existing network tool envelopes remain valid; typed feedback is additive via
  `report_domain_knowledge_gap`. Reviewed complete technical replay does not
  reopen merely because its legacy applicability label is generic.
- Verification: domain conformance/type checks pass. Last full PostgreSQL 16 run:
  373 tests and 250/250 evals. Subsequent public legacy-replay regression and the
  focused cohort (27 tests including 16 existing urgent regressions) pass. Tests
  cover eight simultaneous learning lanes, Pause, bounded/unseen evidence,
  citations/private echo, independent incomplete/partial review, stale feedback,
  active-release exact replay, component version mismatch and real MCP/API roles.
  The canonical deployment will rerun every gate on the final clean commit.
- First-fix observation at 06:38 UTC: the real Hugging Face question again has
  completed verification, publication and deep review tasks. The macOS/Node
  question retains its focused discovery task. Neither observation establishes
  complete original-question closure. Technical-domain deployment is pending.

## 2026-10-17 — Learning repeated discovery and stranded older-run evidence

- Evidence, 05:38–05:47 UTC, live `53c60bf`: user demand
  `7ddc8291-bf44-4f8e-80b2-4fd62a991638` (macOS/Node/Tailscale diagnosis)
  remained unresolved after 354 discovery tasks over ten days. The latest three
  completions added no source or reused fragment and returned 2–3 duplicates.
  Demand `ae85265e-9d39-4024-ab60-66e6b13277bb` (Hugging Face downloads)
  had no source work since October 14 11:30 UTC. Its newer run `b9c4ef42`
  was auditing with zero ready fragments; older failed run `0a8a21ee` retained
  two unreserved queued fragments at attempt 9. A second read-only selection
  confirmed the corrected ordering chooses that older run without resetting
  attempts. At 05:44:50 UTC the compact learning check reported zero complete
  question replays in 30 minutes, 655 discoveries without new/reused evidence,
  and 45 sources with ready evidence and no live task. These are learning
  failures despite healthy executors, not proof that every unanswered question
  has publicly available evidence.
- Causes: `withLeasedKnowledgeDemand` replaced the nested demand object and
  discarded diagnosis/subquestions/search expansions already queued by the
  scheduler. Discovery was limited to one search, without previous search
  outcomes, and excluded only 20 sources owned directly by that demand.
  Independently, analysis always preferred a newer nonterminal processing run,
  hiding queued evidence in an older failed run even while the source remained
  nonterminal. Existing demand-first priority was already active; raising a
  generic numeric priority would not correct either defect.
- Correction: lease the latest completed diagnosis and replay coverage, retain
  stored diagnosis for compatibility, and give discovery its last three results
  plus a bounded exclusion set including previously reused sources. Record
  searched official URLs for subsequent attempts. Target up to five focused
  searches at missing subquestions across official project/maintainer docs;
  avoid locale copies and identify missing private evidence explicitly. Prefer
  runs with ready analysis evidence or unverified candidates for the requested
  stage, preserving their run IDs, reservations and retry counts through analysis
  and verification. No production row edits, model/capacity changes, cooldowns,
  quotas or publication/replay relaxation.
- Monitoring: the existing two-hour `clideck` heartbeat and project rules now
  prioritize closure of real unknown/partial questions over background growth.
  `ops/sql/learning-health.sql` provides a bounded read-only aggregate and stable
  old/repeated question samples without generating synthetic demands. It avoids
  treating `last_seen_at` (also updated by incomplete replay) as progress.
- Validation so far: new diagnosis-preservation regression fails on the old
  implementation and passes on the correction. Node 24 type checks/build and
  all database-free tests passed (245 total; 108 database tests skipped).
  Added database regressions for current diagnosis/history in old queued leases
  and older-run recovery through analysis and verification with unchanged attempts.
  All 16 urgent-learning database regressions passed on disposable PostgreSQL 16.
  The unrelated lab assurance
  test had expired on October 15; freeze its test clock so real production
  expiry checks remain enforced. The first canonical preflight stopped on seven
  integration assertions before any production change: the multi-connection
  intake test left 20 synthetic demands/targets behind. Other test schedulers
  recovered them, making results depend on file order. Delete those test-owned
  records in cleanup instead of parking them as paused/unresolved. A fresh full
  PostgreSQL 16 run now passes all 353 tests and 250/250 evaluation fixtures.
  A second canonical preflight exposed a UI-test race: analysis rendered its
  detected context before its busy flag cleared, so the test clicked a disabled
  Search button. Wait for the button to become enabled; no product UI change.
  The canonical deployment must rerun its gates on the clean final commit.
- Resolved local preflight blocker: Docker Desktop responded to neither `docker ps` nor its
  local socket `_ping` (5-second timeout). Do not bypass the canonical deploy or
  run write-based regressions against production. User approval to restart
  Docker was requested because other local containers would be interrupted.
  The user authorized a restart; normal stop timed out, the supported force-stop
  and start commands succeeded, and the existing containers became healthy again.
- Deployment: clean main `266de23045097d317d61d9b1c8d7f772757f0213` verified
  by the canonical Node 24 script, all 353 tests/250 evals and ordinary build,
  backup, migration/grants, reconciliation, switch and smokes. Backup directory:
  `/var/backups/clideck-mcp/deploy-20261017T055739Z-266de23`.
- Initial read-only baseline, 06:32:38 UTC: all four services active/NRestarts 0,
  capacity 8/settings version 8 and both model profiles unchanged. Eight fresh
  executor heartbeats (0–6 seconds), eight valid leases, zero expired. Since
  06:30 UTC 37 AI runs completed; 13 analysis/11 verification/12 deep reviews and
  eight publications completed. This is progress, not proof of original-question
  closure or a completed extended soak. Observation restarts at this baseline.
- Further confirmed cause: software facts without resolved vendor AND network OS
  are excluded from exact network applicability retrieval. The Hugging Face
  demand has 2,628 published revisions with neither catalog identity. macOS is
  absent from that catalog. A component-aware technical domain and direct,
  reviewed original-question synthesis are being added for the user-authorized
  scope: macOS/Linux, Node/Python, tools and APIs. No fabricated network OS or
  rewriting old published revisions.

## 2026-10-09 — Checked-out PostgreSQL client error terminated worker

- Evidence: the worker exited at 06:10 UTC on `bb8b234` with an unhandled
  `Client` error, `Connection terminated unexpectedly`, from pg 8.22.0.
  systemd recorded exit status 1 and its first automatic restart, starting
  again at 06:10:43 UTC. At 07:13–07:14 UTC all eight executor heartbeats were
  fresh, zero leases were expired, and 153 AI runs completed in five minutes.
  The underlying connection interruption is not established by this stack.
- Cause: `createDatabase` handled only pool errors. pg-pool removes its idle
  error listener while a client is checked out, leaving errors between queries
  unhandled. This affects both transactions and the dedicated statistics client.
  Confirmed against installed pg-pool source and the official client error
  contract: https://node-postgres.com/apis/client#events.
- Correction: install one logging error listener when each pool connection is
  created, retaining it while checked out. Existing query rejection, rollback,
  broken-client disposal and bounded retry behavior remain in place; no process
  restart workaround, connection retry, capacity/model or queue policy change.
- Validation: four targeted tests passed against disposable PostgreSQL 16.
  New regressions terminate an actual checked-out backend while idle between
  queries, verify logged errors and replacement connections, and confirm that
  an interrupted transaction rejects without committing its write while a later
  transaction succeeds. The test observes only `end`, so it cannot mask a
  missing application `error` listener. Existing rollback-timeout disposal
  and mechanical-lease renewal regressions also pass.
- Deployment: clean `main` commit `53c60bf6146578e3ee08af20bf39bb3223ec6fc4`
  verified through `ops/scripts/deploy-production.sh` with Node 24. All 350 tests,
  250/250 evaluation fixtures, type checks and local/Linux builds passed. Full
  backup, migration/grant checks, reconciliation, applicability/statistics,
  atomic switch and public protocol smokes completed; the script restored the
  local executor pool. Backup (7.6 GB with checksum):
  `/var/backups/clideck-mcp/deploy-20261009T072249Z-53c60bf`.
- Live acceptance, 07:50:46–07:53:07 UTC: API, worker, admin and researcher active
  with zero automatic restarts. Public health/ready returned ok/ready;
  authenticated settings/models/Overview returned HTTP 200 and the new SHA.
  Enabled capacity 8, settings version 8 and both model profiles are unchanged;
  model catalog is fresh with no catalog/pricing error or open circuit.
  All eight executor heartbeats were 0–4 seconds old and running. Eight AI runs
  were active; task leases were valid (8–9 total across the two snapshots),
  with zero expired leases. Successful AI completions increased from 25 to 50
  between 07:52:03 and 07:53:07, with completions on every lane. Diagnosis,
  analysis, verification, deep review, publication, discovery and mechanical
  acquisition/conversion/chunking all advanced. One `AGENT_ARTIFACT_REJECTED`
  retained the existing validation path; no fresh internal service error,
  uncaught client error or process exit was observed.
- The read-only observation window restarts at 07:53:07 UTC. This short acceptance
  does not establish an extended soak or the cause of the original connection
  interruption. The regression proves error handling and transaction recovery
  against a real disconnect on the disposable database, without terminating
  production connections.

## 2026-10-01 — Expired leases stranded all executor capacity

- Evidence at 16:28–16:32 UTC on `df46aa3`: eight tasks still `running` with
  leases expired at 05:00–05:05 UTC, zero valid AI runs, all eight fresh executor
  heartbeats reporting `standby/capacity_reached`; five ready tasks waited.
  Fidelity's extractor-history query ran for minutes while holding the scheduler
  transaction. Its EXPLAIN scanned the date-only agent-run index and filtered by
  task for each candidate; no task/history index existed. Recovery was in that
  same transaction, so a preparation timeout rolled it back.
- Additional evidence: collection `8f891ef7-9308-4382-b403-dab54264b49f` had a
  200-page budget already consumed and a 200-item cursor; it repeatedly logged
  zero pages and immediately rescheduled itself. The local launchd pool was
  pinned to Node 20 because installation inherited the shell's Node executable.
- Correction: migration 048 indexes exact task/started-at history; materialize
  and lock at most 80 audit candidates before evidence/history joins. Commit
  expired-lease recovery independently, using its own advisory lock and
  SKIP LOCKED, and count only valid leases against executor capacity. Bound
  scheduler/recovery statements on the server below the existing 10-second
  client deadline. A finished collection budget clears its cursor; each later
  scan gets its own budget while preserving lifetime counters and existing
  refresh policy. Deployment/launchd installation require and pin Node 24.
  Models, selected capacity, source policy, immutable knowledge, lease retry
  limits, circuits and operator Pause/Resume are preserved.
- Validation: 48 targeted tests passed on a fresh disposable PostgreSQL database;
  the 17 recovery/urgent tests passed again after adding exact extractor-history
  coverage. Type checks passed. Tests demonstrate recovery surviving preparation
  failure, independent scheduler/row locks, live-lease preservation and finite
  retry exhaustion, collection scan completion/renewal, and original extractor
  model/effort selection. Node 20 installation fails before changing launchd.
- Deployment: clean `main` commit `bb8b234a10e2b3e64bc3f2c8ab4e6bbf841d4f93`
  verified through `ops/scripts/deploy-production.sh`. All 348 tests, 250/250
  evaluation fixtures, type checks and local/Linux builds passed. Full backup,
  migration 048, grants, reconciliation/statistics, atomic switch and public
  protocol smokes completed; the script restored the selected executor pool.
  Backup: `/var/backups/clideck-mcp/deploy-20261001T164555Z-bb8b234`.
  API/admin/researcher started at 17:02:56 UTC, worker at 17:02:57 UTC; all
  remain active with zero automatic restarts. Launchd now pins bundled Node
  24.19.0. Enabled capacity 8, settings version 8 and both model profiles remain
  unchanged; the model catalog is fresh with no catalog/pricing error or circuit.
- Production-scale history acceptance: read-only EXPLAIN ANALYZE of the bounded
  preparation query (without FOR UPDATE) measured 1.755 ms for two candidates
  and 84.458 ms for a source with 4,581 pending candidates, materializing only
  80 before history joins. Both plans use `agent_runs_task_history_idx`; exact
  history lookup measured 0.103/0.098 ms. Lock/recovery behavior is covered by
  the integration regressions. These are individual samples, not a latency SLA.
- Live acceptance, 17:03–17:14 UTC: eight fresh, healthy running executor
  heartbeats and eight valid leases, zero expired leases. Every lane completed
  work; at 17:12:16 UTC 137 AI runs were completed with no failed/timed-out runs.
  Completed stages included 5 diagnoses, 35 analyses, 47 verifications, 50 deep
  reviews and 46 publication tasks, plus acquisition/conversion/chunking.
  At 17:13 UTC 239 new revisions existed, 233 currently active; Fidelity checks
  recorded 128 passed and 32 repair outcomes, retaining the normal repair path.
  The initial five-fragment analysis completed at 17:08:59 UTC and its
  executor subsequently completed nine more runs. No active database query
  older than 10 seconds was observed at the acceptance snapshots.
- Collection acceptance: the exhausted collection now has an empty cursor,
  scan counter zero, unchanged lifetime 200 pages and a future refresh time.
  Only one zero-page completion appeared after switching, with no repeat loop.
  Authenticated settings/models/Overview returned HTTP 200 in 257/108/2,362 ms;
  Overview reported the deployed SHA and all eight executors healthy/running.
  An initial pool catalog-report failure at 17:03:06 resolved; no later executor
  errors were observed, and subsequent catalog reads were fresh/error-free.
- Public acceptance: interface query for Cisco Catalyst 9300 / IOS XE 17.12.4
  returned complete in 2,444 ms with three non-dangerous references; provenance
  for those actual references succeeded. Existing Catalyst-family normalization
  and documentation-only assurance limits remain; this is service acceptance,
  not exact hardware/patch validation.
- Remaining source-level outcomes: upstream HTTP 403/429/503 attempts occurred;
  three acquisition tasks exhausted their existing retry limit (two 403, one
  429). One continuation from a September 21 processing run correctly closed
  with `FRAGMENT_ATTEMPTS_EXHAUSTED` after its fragment reached ten attempts;
  no new AI run failed. Neither outcome blocked the remaining lanes. No retry
  limit, global cooldown or quota was added. Service warning/error logs after
  switching contained only the external HTTP failures, with no database timeout,
  lease-validation or grant errors.
- Receipts: `artifacts/operations/2026-10-01-pipeline-recovery/` contains the
  first/final read-only SQL snapshots, admin responses, history plans and public
  MCP summary (local ignored evidence). Restart the read-only observation window
  at **2026-10-01 17:12 UTC**. No completed extended soak is claimed.

## 2026-10-01 — Public interface search and provenance retrieval

- Evidence: the OpenAI P4 interface-state/source-metadata prompt repeatedly
  returned `RETRYABLE_INTERNAL_ERROR`; the public call reproduced it. On
  372629 production revisions, its vendor broad-search EXPLAIN measured
  14940.963 ms against the unchanged 10 s database deadline. Wide
  applicability/trust/context joins ran for 12705 rows before the limit.
  Output-format words generated unrelated FTS candidates. P1 also returned a
  dangerous password-recovery workflow because its incidental verification
  steps contained `verify`/`operational` words.
- Correction: materialize active, domain/kind/vendor/exclusion-filtered ranked
  IDs before broad-search metadata joins; keep the same bounded candidate
  count and ranking. Strip the requested provenance-output clause from search
  intent and ignore generic find/guidance/verify wrappers. Dangerous results
  must match the primary title/summary/command/action-step purpose or a supported
  capability, rather than only incidental procedure checks. Related dangerous recovery and
  cross-platform upgrade guidance remains available with its safety metadata.
  Immutable publication/provenance, applicability rules, 8 executor lanes,
  model profiles, pause/leases/circuits and query deadlines are unchanged.
- Validation: type checks and 20 targeted tests passed on a disposable seeded
  PostgreSQL database, including both exact publication prompts, contaminated
  recovery evidence, explicit recovery retrieval and portable exclusions.
  Read-only production EXPLAIN measured 1000.544 ms for vendor expansion and
  1058.410 ms globally; only 20 metadata rows are joined. These are individual
  observations, not a latency SLA or extended soak. Deployment and exact public
  MCP rechecks ran after the standard production script. The first preflight
  passed all 345 tests but stopped before production changes on 4/250 evaluation
  template lookups: the initial guard omitted executable apply steps from
  structured change contracts. Keep those action steps, excluding incidental
  verify/check/confirm/validate/compare steps; all four CLI-template regressions pass.
  No restart or larger timeout was used to mask a failure.
- Final deployment: `df46aa3bf541828ba6ab5eb301f3f07f10b3b47c` verified through
  `ops/scripts/deploy-production.sh`; all 345 tests and 250 evaluation fixtures,
  type checks/build, full backup, reconciliation/statistics and live smokes passed.
  Backup: `/var/backups/clideck-mcp/deploy-20261001T040937Z-df46aa3`.
  The local Luna pool was restored by the script. API/worker are active with zero
  automatic restarts; pipeline enabled/capacity 8/settings version 8 and selected
  gpt-6-luna low/medium, High fallback gpt-5.6-terra medium remain intact.
- Post-deploy public acceptance: exact P1 returned complete in 1740 ms with three
  safe interface records, without the unrelated password-recovery workflow.
  Exact P4 returned complete in 2554 ms with three safe records; provenance for
  those actual returned references succeeded in 85 ms with official Cisco source
  metadata. Public revision `9eccdd05-cf43-402f-a3a6-431f0da310ac` remains active.
  Raw public receipts: `artifacts/publication/search-fix-public-retest.json` and
  `search-fix-public-provenance.json`. The read-only acceptance window restarts
  at 2026-10-01 04:28 UTC; these observations establish neither an extended soak
  nor exact patch/hardware validation of the already disclosed Catalyst-family
  normalization. Neither is a new publication blocker for these corrected cases.

## 2026-09-30 — Urgent learning correction

- Evidence/cause: the audit above measured 15 lost diagnoses, unrelated EVPN
  replay and no Fidelity progress. The global trigger dropped durable inserts;
  orphan reconciliation and terminal-source audit selection were incomplete.
- Minimal correction: migration 044 replaces the global diagnosis cap with
  per-demand uniqueness and repairs orphans. Durable request recovery, urgent
  scheduling at each stage and immediate publication retain leases, selected
  capacity, circuits and operator pause. Replay preserves original context,
  feature and action; source reuse requires relevance. Fidelity retains its
  original processing run and extractor/verifier identity on terminal sources.
- Operator visibility: Requests & Learning shows progress and waiting reasons;
  optional MCP feedback/status tools and authenticated admin feedback re-open
  gaps without quarantining knowledge on an unverified user complaint. Missing
  context remains visible and requires clarification.
- Statistics correction: materialize the projected active-knowledge coverage
  once per refresh instead of repeating the expensive public-view scan four
  times. Public response contracts and visibility rules remain unchanged.
- Validation before deployment: 331 tests and 250 evaluation fixtures passed
  on a fresh disposable PostgreSQL database; network pack validation passed.
  Added parallel-20, duplicate, orphan/recovery, role-grant, urgent-claim,
  terminal/original-run and EVPN/OSPF regression checks.
- First deployment: `ed4ae50c5dc8eb1d0b2c40e696608ef537240a95` through the
  production script, migration 044 and smoke checks passed. Twenty parallel
  genuine unknown questions all received durable learning IDs; no orphan
  queued/running diagnosis remained. All diagnoses completed; research and
  source preparation progressed, but no complete answer yet at the interim
  21:10 UTC checkpoint. Official-source gaps remain explicit.
- Follow-up cause: the worker awaited expensive statistics before every source
  operation. The projected coverage query measured 12.225 s against a 10 s
  client timeout; retries kept the August 30 snapshot and delayed sources.
  Move one refresh to its own background pool, use a consistent transaction,
  sequential aggregates, a 55 s server deadline and a 60 s client deadline.
  Preserve the fast public cache and fallback. Future retry tasks now consume
  urgent queue capacity only once ready; domain aliases/plurals match in both
  source reuse and evidence filtering.
- Follow-up validation: 334 tests and 250 evaluation fixtures passed on a fresh
  database, including nonblocking single refresh and future-retry/full-background
  queue regression checks. Follow-up `7bc91258c9f14b5bd75c04ecb1534978da04fce0`
  deployed successfully; the worker refreshed statistics at 21:26:27 UTC in
  18.647 s with no cache error, while public reads remained fast.
  Post-deploy observation found worker-role journal recovery missing UPDATE
  permission: SELECT FOR UPDATE requires it even without rows. Add only the
  two recovery columns and intake-function execution to the existing worker
  grants; verify recovery as both real scheduler roles.
  Four diagnosed cohort questions remained queued behind a shared topic's
  exhausted state and future seven-day eligibility. Topic history now orders
  ready user questions instead of blocking them; retain each demand's retry
  date, live-task uniqueness and circuit isolation. Terminal-source audits
  also join urgent materialization instead of waiting behind a full background
  queue. Both scheduling failures were reproduced before correction.
  Final correction passed 336 tests and 250 evaluation fixtures on a fresh
  database, plus type checks and network-pack validation. The worker-role
  failure was reproduced before applying the scoped grants and passed after.
  Deployment of `ae14e1d9cf21b9526af8c7bfa1c1ac3b2d083ed4` was stopped during
  backup before application switching: a read-only production-scale plan check
  timed out at 15 s. The terminal-source correlated candidate lookup rescanned
  the large table. Replace it with one distinct source-ID set; the same
  production-scale read completed in 784 ms. Deployment cleanup restored the
  local executor pool; the application remained on `7bc9125`.
  Final corrective deployment and live answer result pending.
  The short acceptance window is not a completed extended soak.

## 2026-09-30 — Search backlog delayed prepared demand evidence

- `56fb9fe722caeb4a00fc9e470b39a74e8fbec04c` deployed through the production
  script. Worker recovery grants verified, service restart count zero, all
  eight selected-model executors running. Conversion and segmentation resumed
  (15 and 10 passed checks after 21:56:30 UTC); no lost diagnosis tasks.
- At 22:00 UTC the cohort had 12 prepared sources and 160 queued fragments,
  while 95 queued discovery tasks took precedence over newer source work.
  Queue reservation counted searches as source progress; equal task priority
  plus creation time also picked an older search even with analysis ready.
  Topic fairness ordering preceded the explicit user-demand priority.
- Correction: reserve ready analysis/verification/review independently from
  searches; prefer active source windows before historical terminal audits;
  use source progress to break equal-priority lease ties. Demand priority
  precedes topic fairness. Keep diagnostics first, physical capacity, leases,
  retry dates, circuits, publication policy and operator pause unchanged.
- Regression reproduced the search-before-analysis lease on the previous
  release; coverage also includes simultaneously full background and urgent
  search queues. All 337 tests and 250 evaluation fixtures passed on a fresh
  database; type checks passed. The revised read-only production source
  selection took 829 ms. `7c58632c727b0632aef52fea2e2760d89549a369`
  deployed successfully; all four queued cohort demands entered discovery.
  Deep review resumed (38 completions by 22:27 UTC), worker restart count zero.
- Further observation: the shared source-progress reservation still let a
  large older review backlog block analysis and Fidelity. Separate ready
  reservation counts for analysis, verification, Deep Medium and Deep Low;
  every class may queue the selected operator capacity, while physical leases
  enforce that capacity across all classes. Prepare analysis and verification
  before review refill. No new lane cap, cooldown or quota.
- Only candidate-bearing sources enter verification selection. Migration 045
  indexes extraction task history and pending published-candidate audit joins;
  the old live-task/open-candidate indexes omitted those rows.
- Before the correction, full review and verification queues both reproduced
  missing analysis. The terminal/original-run regression now also includes a
  full urgent analysis queue. All 339 tests, 250 evaluation fixtures, type
  checks and network-pack validation passed on a fresh database. `7be2bfd`
  deployed successfully at 22:58 UTC; migration 045, smoke tests and settings
  (enabled/8, selected models) verified. All 20 original questions remained
  unknown; the new scheduler reached a separate analysis-history timeout.

## 2026-09-30 — Analysis history lookup timed out at production scale

- Evidence: after `7be2bfd`, the worker logged Query read timeout inside
  `queueSourceWork`'s fragment selection. PostgreSQL EXPLAIN showed a parallel
  full scan of `knowledge_candidates` even for one fragment's historical keys.
  The missing evidence-fragment index and history projection during relevance
  selection made urgent preparation roll back. Restarting did not correct it.
- Correction: select and lock at most 16 relevant fragments in a materialized
  CTE before reading their history. Migration 046 indexes fragment ID and stable
  key across all candidate statuses. Preserve relevance ordering, all historical
  keys, context bounds, transactional reservations and SKIP LOCKED.
- Validation: the history/relevance regression and all urgent-learning tests
  pass. On a fresh database, 340 tests and 250 evaluation fixtures passed; type
  checks passed. A separate production-scale Fidelity read used migration-045
  indexes and completed in 6.144 ms, so no speculative change to it was needed.
  `18064091fd831940d97aa049eb5ecace70fb66dd` deployed at 23:21 UTC; the history
  probe now uses an index-only scan (0.246 ms). By 23:37 UTC: 52 analyses,
  82 verifications, 76 publications; 317 Fidelity passes and 32 repairs since
  restart. Worker restart count zero, no new worker query timeout. Public MCP
  confirmed the formerly unknown Junos SRv6 local-SID question (HTTP 200);
  the remaining 19 original queries were still unknown in the first public
  recheck. These are observed answers, not counts of newly learned revisions.

## 2026-09-30 — Completion replay changed unspecified vendor context

- Public replay exposed three internal completions still unknown to an OS-only
  Linux request. Read-only probes at limits 3 and 5 reproduced the difference:
  an omitted vendor resolves to NULL; the stored display label `Not specified`
  resolves to a real legacy vendor/OS and falsely accepts a tc NAT configuration
  for reverse-path-filter inspection. Public intake correctly reopens the gap.
- Correction: reconstruct replay context without the display-label vendor.
  Preserve explicit nulls rather than filling them with diagnostic guesses;
  retain diagnosis fallback only for keys absent from older stored rows.
  Read intents include identify/determine/compare and require an actual reading
  command/procedure. Domain-pack RPF aliases and XDP constraints reject unrelated
  forwarding/configuration evidence. Migration 047 rechecks potentially affected
  demand completion metadata without changing published knowledge revisions.
- Validation: 343 tests and 250 evaluation fixtures passed on a fresh database,
  plus type checks and network-pack validation. The context integration test
  includes a real placeholder vendor and conflicting diagnostic guesses.
  Execution fixtures now hold the scheduler advisory lock to isolate model/
  capacity checks from unfinished learning fixtures; all lease, drain, profile,
  fallback and pause checks remain enabled. History-batch testing inspects the
  reserved evidence instead of relying on identical transaction timestamps.
  `aaa1b687fea7dfde268f3a13576fe783b59e59b7` deployed through the production
  script at 23:55 UTC; migration 047 and all smoke checks passed. Read-only
  replay of the three Linux demands now retains NULL vendor and returns unknown,
  matching public queries; the NAT configuration no longer satisfies RPF.
- Final acceptance, 23:56–23:58 UTC: all 20 public requests returned HTTP 200;
  1 complete (new Junos revision created 23:02:37 UTC, official documentation,
  minimum 25.1R1), 19 unknown with durable priority learning. All 20 diagnoses
  completed, no orphan diagnosis; cohort 1 published/9 processing/10 queued.
  Eight actual executors used selected gpt-6-luna low/medium; capacity/settings
  retained. Latest-release progress by 23:57:59: 9 analyses, 9 verifications,
  7 publications, 34 Fidelity passes and 6 repairs. Worker restart count zero
  and no warning/error in its new acceptance window. Public stats refreshed at
  23:57:42, stale=false; missing-context status explicitly requires clarification
  and creates no research task. Daily pricing cache has 13 models and no error.
- Limits: these short windows and interrupted experiment do not establish an
  end-to-end latency SLA or extended soak. The complete Junos public answer's
  asynchronous Fidelity task remains queued, so do not count it as audit-passed.
  Existing source access, incomplete domain coverage and historical audit backlog
  remain visible; successful publication is not proof that all knowledge is sound.

## 2026-09-30 — Knowledge quality and 20-question learning audit

- Evidence/report: [learning audit](../reports/2026-09-30-learning-audit/REPORT.md),
  with SQL, raw receipts, per-question CSV and executed notebook. Baseline active
  knowledge 351110; 3753/294292 candidate-backed active revisions Fidelity-passed;
  no new extract-fidelity checks after September 7. Missing provenance is legacy.
- Experiment 15:50:49–16:35:38 UTC: 20 genuine unknown MCP requests; five completed
  diagnoses, 15 demands with no diagnosis task; all 20 still unknown after
  42.427–43.855 minutes (also unknown at the 22-minute checkpoint). First diagnosis
  13.102 s. One internal published replay
  reused OSPFv3 priority for an EVPN DF question, so it is not a learned answer.
- Causes: live `pipeline_tasks_single_diagnosis` returns NULL globally;
  `queueDemandDiagnosisWork` excludes orphan queued demands. Source reuse selects
  same-target documents without positive relevance. `queueSourceWork` exits on
  terminal sources before Fidelity; stale stats refresh reports query timeout.
- Required correction: normal migration plus orphan reconciliation, semantic
  replay/relevant source reuse, source-independent Fidelity audit, stats refresh
  optimization. Preserve per-item leases/deduplication and selected 1–8 capacity.
- Deployment/correction: none; live application remains `04ddae1`. Settings and
  services unchanged. This measured failure is not a clean soak baseline; apply
  root-cause fixes, then repeat the experiment and start a fresh read-only soak.

## 2026-09-30 — Configurable execution and obsolete local runtime

- Before deployment: production `b48d745` services healthy, enabled/8, no running
  agent tasks, one fresh executor heartbeat; PostgreSQL `jit=off` preserved.
- Cause: local unified pool was unregistered; two legacy standalone executors
  remained on Node 20 and configured Codex path no longer existed.
- Correction: versioned profiles/capacity with atomic reservations, model-scoped
  circuits and Fidelity identity; authenticated runtime catalog and dated official
  prices; pinned Node 24 launchd pool, retire legacy executors through the normal
  deployment workflow. Corrected ignored Codex path and env mode to `0600`.
- Deployed clean `main` commits `d1ed0bb0283c484f92474071a9c2039ca53c225d`
  then `04ddae1ea2de7e935e452cdd38bfbd500dd9e873`, both through the production
  script with backup, migrations, grants, Linux build and smoke checks.
- Additional role check found missing admin column privileges for model retry
  and cold Fidelity-profile creation. Corrected only required UPDATE/INSERT
  columns; regression executes settings/retry/profile queries under the actual
  `clideck_mcp_admin` role rather than the fixture's PostgreSQL owner.
- Validation: typecheck/build passed; 323 tests and 250/250 evaluations passed,
  dangerous false-safe count zero. Desktop/mobile browser checks covered model
  selection, capacity save and readonly production demo without console errors.
- Real production web canary: admin-selected `gpt-6-luna`/low, capacity 1,
  `source_discovery` completed in 19,006 ms with accepted structured output.
  Run snapshot retained `luna`, settings version 2 and the selected model.
- High acceptance used a disposable database because no High task was eligible
  in production: admin API → real bridge/lease/coordinator → authenticated Codex
  `gpt-6-luna`/medium → accepted `demand_diagnosis`, 10,364 ms. This verifies
  execution/routing, not comparative model quality or production High ingestion.
- Live capacity reduction 8 → 2 preserved existing runs; after draining, two
  active runs used the new version. Pause terminated both Codex processes
  4,923 ms after API acknowledgment; retry API accepted under the admin role.
  Original profiles/capacity were restored and Resume enabled the pool.
- At 06:06 UTC: all eight coordinator heartbeats observed; completed production
  runs continued, only the intentional Pause cancellations in the sample.
  Health/readiness/admin Models/demo Models returned 200; settings/models/
  Overview reads took 192/73/2,624 ms. Catalog/pricing refresh had no error;
  official Standard-credit rates refreshed at 06:05:08Z. PostgreSQL `jit=off`;
  no structured service error in the 05:47–06:06 UTC sample.
- Restart the read-only soak from this baseline. Extended observation and
  Cisco/Akamai recovery remain unproven; no default model change was made.

## 2026-09-21 — Temporary intake recovery without an application change

### Evidence and cause

- Discovery found URLs but its preflight rejected them: the 15:21 UTC hourly
  snapshot contained 209 completed searches, zero new sources, five duplicates,
  and 362 rejected URLs. Earlier failure aggregation identified HTTP 403.
- On two official Cisco documents, identical Node HTTPS requests returned
  Akamai 403 with either installed CliDeck User-Agent and HTTP 200 with
  `curl/8`. Official Linux documentation remained accessible with the installed
  downloader's User-Agent. The Cisco issue remains unresolved.
- The installed website-intake function initially rolled back with PostgreSQL
  42501 on `source_collections`: the admin role could read this table but lacked
  the insert/update privileges required by that function.

### Authorized operational correction

- After explicit user approval, granted `clideck_mcp_admin` column-level INSERT
  on `coverage_target_id, canonical_url, vendor_domain, collection_type, status,
  crawl_depth, link_limit, path_prefix, intake_job_id, next_scan_at`, and UPDATE
  on `link_limit, path_prefix, intake_job_id, status, next_scan_at, updated_at`.
  Verified that DELETE and UPDATE of `canonical_url` remain unavailable.
- Called the already-deployed `createWebsiteIntakeJob` with the configured admin
  actor for `https://docs.kernel.org/networking/index.html`. Its normal audit
  and scope checks remain intact. Job: `d06743cd-bff9-406a-a617-b19410751c5d`;
  collection: `33cee1ab-715a-4691-b31f-9ab867f1a974`, scoped to `/networking/`.
- No application code, deployment, restart, schema migration, commit or push.
  Production remains `b48d745f255fc706a6886ef38eba0e0ab3f0b92b`.
  Grants were applied operationally only; a future grant reconciliation must
  account for them rather than assuming the repository already contains them.

### Verification

- At 17:04:11 UTC the collection had discovered 219 new sources. Four acquisition
  tasks had completed successfully and queued conversion; 215 sources remained
  approved for acquisition. This verifies restored downloads, not completed
  analysis/publication or resolution of Cisco blocking.
- This timestamp starts the fresh read-only observation baseline; no extended
  soak is claimed. Source provenance, deduplication and publication checks were
  not bypassed. Earlier forced Linux searches yielded only duplicates/404 and
  were not considered a successful recovery.

## 2026-09-08 — PostgreSQL JIT delayed admin and demo Overview

- Evidence/cause: nine Overview 502s at the 10-second timeout; source-intake
  query took 25.350s with 1,241 JIT functions versus 1.990s without JIT.
- Correction: authorized cluster `jit=off` via configuration reload; no restart,
  application deploy, timeout increase or lane restriction. Stored in
  `postgresql.auto.conf`; reversal is `ALTER SYSTEM RESET jit` plus reload.
- Result: fresh connection inherited off; Overview 1.951s, public demo 200 in
  2.449s, stats 200 in 0.200s, eight executors enabled, zero service restarts.
  Application remained `b48d745f255fc706a6886ef38eba0e0ab3f0b92b`; baseline only.

## 2026-09-01 — Future refresh fallback repeated only eight targets

- Cause: 933 searches repeated eight of 325 targets; failed preflight moved
  their `next_check_at` only 30 minutes, always ahead of untouched future targets.
- Fix: due-work ordering retained; future-only fallback rotates least recently
  searched first. No calendar blocker/cooldown added.
- Deployed `d5a27589bb0c16554c69b0cdd5c09fca4bceed57`; DB/eval gates passed.
  First sample: 77 searches/77 distinct targets, 19 new sources, acquisition and
  conversion resumed, fresh eight-lane activity, no new circuit/failure.

## 2026-09-01 — Discovery web search was routed through a disabled host

- Cause: 2,206 nominal searches, no new source, 60.6M input tokens; standalone
  search needed the code-mode host that executor flags disabled.
- Fix: enable search, `code_mode` and `code_mode_host` together only for bounded
  web-research tasks; keep other capabilities/secrets isolated.
- Deployed `80bd108e157e19b6838b88d21b478122d515a05a`; first 75 searches inserted
  four sources, no missing-search-tool reports; one source reached analysis.
  DB/eval/smokes passed, all executors fresh, no circuit/service restart.

## 2026-09-01 — Identical source bytes exhausted acquisition retries

- Cause: two Arista URLs hit `source_candidates_content_hash_idx` five times;
  byte-identical content was mishandled as failure instead of a normal duplicate.
- Fix: content-hash advisory lock and duplicate cleanup; preserve uniqueness and
  parallelism for different content. Migration 040 retries only that constraint.
- Deployed `bea935bf9387a20093a3f37fda27c2aad12b915a`; both retries became
  `duplicate_reason=content_hash` on first attempt without new artifacts.
  DB/eval/smokes passed; no recurrence in the new baseline.

## 2026-09-01 — Acquisition run ID used one parameter as UUID and text

- Cause: two new sources exhausted retries on `42P08`; one SQL parameter had
  conflicting UUID-column and text-JSON typing after successful download.
- Fix: cast UUID once, then convert to text; exact failure migration retains
  terminal task history and requeues only affected sources.
- Deployed `74e5f65942c5d29acafe8acd0b20977373969694`; both acquired on first
  retry with matching task/JSON run IDs and queued conversion. DB/eval/smokes
  passed; 07:44:26Z baseline had fresh eight-lane work and no repeated `42P08`.

## 2026-09-01 — Calendar and stage caps idled all eight executors

- Cause: all 325 targets future-dated; single Discovery/claim, Review/Fidelity,
  Demand and buffer caps prevented work. Deploy restored old capacity; admin
  also allowed reducing the eight physical lanes.
- Fix: continuous eligible refresh, independent tasks on every free lane, fixed
  capacity, Pause/Resume only; lifecycle scripts no longer restore old caps.
- Deployed `0d4638cdab95e8af3785d852807cc97fb4c3a2ce`, then lifecycle correction
  `cdde88c0d42c4437da43219e6bf1654d98165ca2`. DB/eval/smokes passed; repeated
  06:23–06:26Z samples showed 8 running/0 standby with changing task IDs,
  healthy services and no open circuit. [Capacity policy](PIPELINE_CAPACITY_AUDIT.md).

## 2026-09-01 — Vendor-neutral knowledge broke the demo list contract

- Cause: intentional null `vendor_slug` violated the public/admin Zod schema,
  making `/public/v1/demo/knowledge?limit=3` return 500.
- Fix: nullable revision vendor matching the view; coverage remains vendor-scoped.
- Deployed `969342d29f70e526e9746d660b79aa50b3c4c209`; DB/eval/smokes passed.
  At 05:34:33Z the list returned 200 with intact vendor-neutral records.

## 2026-09-01 — Terminal discovery leases stranded coverage targets

- Cause: three `discovering` targets had no live task after fifth-attempt expiry.
- Fix: reset only orphaned discovery ownership to queued; preserve live owners.
- Deployed `0928c6233343671a12521ef4b8b94c691793915d`; all three completed fresh
  discovery, no stranded/overdue targets at 05:20:40Z; DB/eval/smokes passed.
  The original future-date restriction was later superseded by the capacity fix.

## 2026-08-31 — Scheduler settings lock must not block lease renewal

- Cause: scheduler held singleton settings row while heartbeat/mechanical claims
  unnecessarily waited for that same row, causing 10-second timeouts.
- Fix: read committed `enabled` without `FOR UPDATE` in those paths; retain
  scheduler serialization, task locks and pause semantics.
- Subsequent entry records deployment `29bdad5e783322725e618dcfe3be8953071d80fa`,
  204 DB tests/250 evals passed; heartbeats recovered, next independent lock
  failure required a fresh correction/window.

## 2026-08-31 — Periodic run reconciliation must not wait on active owners

- Cause: maintenance waited on terminal runs owned by an executor transaction.
- Fix: `FOR UPDATE OF run SKIP LOCKED`; next 30-second pass handles skipped rows.
- Deployed `da1216b87d5f1d70422d682c722e31396500a9fa`; 205 DB tests/250 evals
  passed; 09:11Z baseline clean, but the next check exposed missing intake grants.

## 2026-08-31 — Researcher terminal reconciliation intake grants

- Cause: five `42501` failures updating intake outcomes after lock waits cleared.
- Fix: researcher UPDATE only on `intake_job_sources.status/result/updated_at`
  and `intake_jobs.status/completed_at/updated_at`; privilege regressions deny
  unrelated configuration/ownership columns.
- Later entry identifies deployment `a7cf4a0` and confirms no repeated intake
  `42501`; its observation then exposed the demand replay/reservation defects.

## 2026-08-31 — Known-answer demand reconciliation role contract

- Cause: successful-answer hook lacked API grants on demands/queued diagnosis.
- Fix: exact result/state UPDATE columns and task SELECT/UPDATE columns in grants,
  with production-role integration tests; no general table writes.
- Deployed `566e0d49c4faf763ca6f7d74659dff80ccda6270`; 202 DB tests/250 evals,
  public requests and smokes passed. At 06:58:04Z no new permission/lease error.

## 2026-08-31 — Lost AI leases must stop their model process

- Cause: ignored heartbeat exceptions left a Codex child consuming a lane for
  25+ minutes after its lease exhausted; hundreds of stale-token errors followed.
- Fix: structured `should_stop=true, reason=lease_invalid`; stop child, keep
  executor loop, do not report through stale token. Submissions still assert lease.
- Deployed `501f5b24e1149e533fd35a8f05249862083ce477`; 06:48:41Z sample had
  eight fresh leases, growing knowledge and no new invalid-lease events.

## 2026-08-31 — Reprocess progress and executor reliability

- Causes: mechanical work tied to AI lanes; long OCR outlived leases; retryable DB
  failures killed worker; missing researcher reads/release grants; optional bad
  fields or 64-KiB limit rejected whole artifacts; unknown-context revisions
  broke reindex conservation; circuit cleanup locked rows in conflicting orders.
- Fixes: independent mechanical queues/lease renewal, resilient worker/rollback;
  exact grants checked before switch; 1-MiB researcher bridge; record-wise partial
  acceptance; context-eligible reindex with advancing cursor; deterministic stale
  circuit locks; narrow compensating-release privileges. Provenance/leases remain.
- Initial amended correction `f29766e98d5d58ae7b5da4bf54ccb98f00c71e97`; this
  entry did not record a final combined deployed SHA or extended-soak result.

## 2026-08-31 — Demand replay transaction and fragment reservation race

- Causes: replay lacked eleven relation reads/savepoint (`25P02`); mutable
  fragment status overruled valid reservation; losing circuit probe raised error;
  stale snapshot chose Terra for Low; checkpoint/audit used fast-read timeout.
- Fixes: exact reads and replay savepoint; task lease/reservation authority;
  probe loser remains queued; Terra constrained to eligible Medium tasks;
  release lock/checkpoint 60s, audit 30s, ordinary reads still 10s.
- Deployed `075d44db015fa078eb519e95f60cd91fad01d3e3`; 210 DB tests/250 evals
  and smokes passed; publication/QA resumed but continuation failure reset soak.

## 2026-08-31 — Exhausted continuation blocked every executor claim

- Cause: attempt-ten queued fragment tried attempt eleven, violating
  `source_fragments_attempts_check` on every claim.
- Fix: finite `FRAGMENT_ATTEMPTS_EXHAUSTED`, audited targeted-retry/run/job
  terminalization, claim-side exclusion; preserve the ten-attempt bound and data.
- Deployed `e6931101a09f7432aff9c79d9d52b78ac10c55b4`; 211 DB tests/250 evals
  and smokes passed; 10:49:35Z baseline had eight fresh leases and no recurrence.

## 2026-08-31 — Fidelity scheduler/submission lock inversion

- Cause: profile→candidate submission versus candidate→profile scheduler (`40P01`).
- Fix: consistent ordering and up to three whole-transaction transient retries;
  later hot-row corrections below further shortened/reordered profile updates.
- Deployed `09be91b386f1f77a38b8a97d6b765a92ac45f679`; 212 DB tests/250 evals
  passed; 11:28:28Z baseline clean, then separate profile contention appeared.

## 2026-08-31 — Fidelity profile hot row blocked submissions and heartbeats

- Cause: per-candidate shared-profile updates held the hot row for full batches;
  waiting task heartbeat locks timed out behind valid submissions.
- Fix: profile create-once/read committed, one aggregated counter update;
  heartbeat `SKIP LOCKED` with `task_update_in_progress, should_stop=false`.
- Deployed `9e232d573d984ee5b666ac9436b9b04f5e6c849e`; 213 DB tests/250 evals
  passed; 12:05:35Z baseline clean, followed by the source/profile inversion.

## 2026-08-31 — Final Fidelity source/profile lock order

- Cause: profile update followed by source event opposed scheduler source→profile;
  `ON CONFLICT DO NOTHING` uniqueness check can still wait on profile changes.
- Fix: complete task/source event before the final aggregated profile update.
- Deployed `c99298451d2942824ae7d63cec59c0c4034bff67`; 213 DB tests/250 evals
  and smokes passed; 12:19:23Z baseline eight running, no new tracked errors.

## 2026-08-31 — Terminal-run reconciliation raced active executors

- Cause: run failure cancelled fresh sibling Verify leases; late coordinator
  finish of already-terminal agent runs produced redundant failures.
- Fix: cancel queued/expired tasks only, preserve fresh tasks/fragments;
  terminal finish is idempotent with `already_terminal=true`.
- Deployed `43d75f4f552121971b5c7586f21601f44c655c78`; 214 DB tests/250 evals
  passed; 13:25:58Z baseline clean. The 72 queued-fragment backlog runs were
  legitimate, not orphans.

## 2026-08-31 — Completed work retained nonterminal run state

- Cause: 59 drained runs stayed extracting; eight verified candidates retained
  terminal publication reservations and could not republish.
- Fix: clear only terminal reservations; close runs only with no tasks,
  claimable fragments or unresolved candidates; preserve legitimate backlog.
- Deployed `606a02956f208e3f3b603175434dcca76785497c`; 215 DB tests/250 evals
  passed; 13:56:25Z all 59 closed, stale reservations/true orphans zero.

## 2026-08-31 — Compensating checkpoint used the fast-read timeout

- Cause: release 6960/7080 full snapshots used 10s instead of ordinary checkpoint
  60s; both timed out on the 121k-row active state.
- Fix: same `publicationSerializationTimeoutMs` on compensating checkpoint.
- Deployed `4d9c69abacf18de2862d427aa987174147582aa3`; 215 DB tests/250 evals
  and smokes passed; 15:07:19Z baseline clean. Live checkpoint-boundary observation
  was still pending; do not turn that baseline into a completed soak claim.

## 2026-08-31 — Analyze bypassed the Fidelity cap and blocked task events

- Cause: Analyze allocator created Verify tasks; strong source-row locks blocked
  event foreign-key reads and timed out submissions.
- Fix: explicit stage routing, `FOR NO KEY UPDATE` on source rows. The historical
  two-lane Fidelity restriction was subsequently removed; retain lock/routing fix.
- Deployed `756f86be2f821cc172b6dc86ac6b2b2c6e04f7d7`; 216 DB tests/250 evals
  passed; 15:47:46Z eight Analyze runs, zero tracked errors; checkpoint check pending.

## 2026-08-31 — Mechanical scheduler relocked an in-flight source

- Cause: redundant selection/lock delayed a 2,658-page guide's final chunk status;
  second attempt succeeded without lost/duplicated fragments.
- Fix: exclude sources/runs with live mechanical tasks and remove redundant outer
  source lock; keep `queueSourceWork` serialization.
- Deployed `8b5bce37e13cf23b72458a54d55d0c74d50be786`; 217 DB tests/250 evals
  passed; 16:05:10Z baseline clean. Large-task/checkpoint soak still pending.

## 2026-08-31 — Local admin Overview exceeded the database read timeout

- Cause: repeated scans of large candidate/task tables accumulated beyond 10s;
  service-only smoke missed authenticated Overview 502s.
- Fix: one reusable aggregate per large table; keep timeout and response contract.
- Deployed `69c2f6318ea54f907f8d28a0429869a87ceb364b`; 227 DB tests/250 evals
  passed; production Overview 200 in 2.18s, eight cards, no new timeout.
  September 8 later corrected separate JIT overhead.

## 2026-09-01 — Discovery telemetry gate opened a false AI circuit

- Cause: valid artifacts lacked an optional JSONL event; local
  `WEB_SEARCH_NOT_OBSERVED` rejection was misclassified as platform failure.
- Fix: remove telemetry gate/classification; keep real source/acquisition checks.
- Deployed `37e4f779681b040bfd5e8a2dc09810c34a186ae7`; 227 DB tests/250 evals
  passed; circuit cleared and 30→35 searches completed without that error.
  This proved search execution, not full pipeline recovery.

## 2026-09-01 — Terminal processing-run mismatch stranded Analyze backlog

- Cause: 7,636 queued fragments belonged to terminal runs, but scheduler selected
  only nonterminal run IDs and created no Analyze work for eight occupied lanes.
- Fix: prefer nonterminal run, otherwise newest terminal run with claimable
  queued fragments; preserve exact run scope and reservations.
- Deployed `0fcd81d0aa0d7dc73c64ab128c5a3ea2fd04e56a`; 228 DB tests/250 evals
  passed; eight concurrent Analyze tasks, backlog 7,636→7,599, growing QA/knowledge,
  healthy endpoints and no new journal error in the observation sample.
