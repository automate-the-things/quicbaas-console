#!/usr/bin/env python3
"""trivy-npm-tar-exception.py v2: the web toolchain image's one accepted
scanner finding set, npm's own bundled tar (owner ruling (A),
automate-the-things/handbook#312: a stop gap until npm ships the fix).

  trivy-npm-tar-exception.py <trivy.json> <exception.json> [--packument <file>] [--today YYYY-MM-DD]

<trivy.json> is `trivy image --format json` output, already limited to fixed
CRITICAL and HIGH findings (--ignore-unfixed --severity CRITICAL,HIGH).
<exception.json> is scripts/npm-tar-exception.json: the package, the path
inside the image, the installed version, the highest severity accepted, the
exact findings accepted (each by its VulnerabilityID or an alias), the
review-by date, the ruling, the reason and what to watch.

v2 (PR #5 review): the exception names its findings. A tar finding passes
only when all of these hold:
  - its PkgPath is the excepted tar itself (<path> or <path>/package.json),
    not a package nested below it;
  - its InstalledVersion is the excepted `installed` version;
  - its Severity is no higher than `max_severity`;
  - its VulnerabilityID is a listed finding's `id` or `alias`.
A new tar advisory, a CRITICAL, a moved tar or a different tar version
refuses the push, until someone reviews it and lists it. Past `review_by`
the exception refuses every push, whatever the findings: it is renewed only
by an edit someone reviews.

Exits 0 only when
  - every vulnerability is an accepted tar finding as above, and
  - no npm release on the registry declares a tar whose lowest allowed
    version fixes one of those findings: once one exists the exception has
    expired, and the Node and npm pins move instead;
and exits 1 on any other finding (another package, another path, a secret,
a misconfiguration, a license), on an expired exception, and when the
registry cannot be read (the check fails closed).

The registry is read from the exception file's `registry` URL (the npm
package's abbreviated metadata), or from --packument, a saved copy, for
tests. HTTPS_PROXY applies as for any urllib request. The push therefore
depends on registry.npmjs.org whenever tar findings are present: when the
registry is down or the proxy refuses it, the publish fails and is re-run
once the registry answers (an image with no tar finding never reads it).

The expiry reads a tar version above the highest major a finding's
FixedVersion names as fixed: that can end the exception early on an odd
range, never late, and an early end refuses the push (fails safe).
"""
import datetime
import json
import re
import sys
import urllib.request

SEVERITY = {"LOW": 1, "MEDIUM": 2, "HIGH": 3, "CRITICAL": 4}

def die(msg):
    print("trivy-npm-tar-exception: " + msg, file=sys.stderr)
    sys.exit(1)


def ver(s):
    m = re.match(r"^\s*v?(\d+)\.(\d+)\.(\d+)(?:[-+].*)?\s*$", s or "")
    return tuple(int(x) for x in m.groups()) if m else None


def lowest(rng):
    """The lowest version a dependency range allows (^7.5.22 -> 7.5.22)."""
    m = re.search(r"(\d+)\.(\d+)\.(\d+)", rng or "")
    return tuple(int(x) for x in m.groups()) if m else None


def fixed_by(v, fixed):
    """True when tar version v carries one of the finding's fixes."""
    fs = [f for f in (ver(x) for x in re.split(r"[,\s]+", fixed or "")) if f]
    if not fs:
        return False
    if v[0] > max(f[0] for f in fs):
        return True
    return any(v[0] == f[0] and v >= f for f in fs)


def option(args, name):
    """Removes `name <value>` from args and returns the value (None if absent)."""
    if name not in args:
        return None
    i = args.index(name)
    if i + 1 >= len(args):
        die("%s needs a value" % name)
    value = args[i + 1]
    del args[i:i + 2]
    return value


def unaccepted(v, path, pkg, root, installed, max_sev, listed):
    """Why vulnerability v at path is not an accepted finding, or None."""
    if v.get("PkgName") != pkg:
        return "another package"
    if path not in (root, root + "/package.json"):
        return "another path (only %s itself is excepted)" % root
    if (v.get("InstalledVersion") or "").strip() != installed:
        return "installed version is not the excepted %s" % installed
    if SEVERITY.get((v.get("Severity") or "").upper(), 99) > max_sev:
        return "severity above the excepted maximum"
    if v.get("VulnerabilityID") not in listed:
        return "not a listed finding (a new advisory: review it before listing it)"
    return None


def main():
    args = sys.argv[1:]
    packument = option(args, "--packument")
    today = option(args, "--today")
    if len(args) != 2:
        die("usage: trivy-npm-tar-exception.py <trivy.json> <exception.json> [--packument <file>] [--today YYYY-MM-DD]")
    try:
        today = datetime.date.fromisoformat(today) if today else datetime.date.today()
    except ValueError:
        die("--today is not a YYYY-MM-DD date")
    try:
        report = json.load(open(args[0]))
    except (OSError, ValueError) as e:
        die("cannot read the trivy report %s: %s" % (args[0], e))
    try:
        exc = json.load(open(args[1]))
    except (OSError, ValueError) as e:
        die("cannot read the exception file %s: %s" % (args[1], e))
    for k in ("package", "path", "installed", "max_severity", "review_by", "ruling", "reason", "watch", "registry"):
        if not isinstance(exc.get(k), str) or not exc[k].strip():
            die("the exception file has no %s" % k)
    pkg = exc["package"]
    root = exc["path"].strip("/")
    installed = exc["installed"].strip()
    if ver(installed) is None:
        die("the exception file's installed %r is not a version" % installed)
    max_sev = SEVERITY.get(exc["max_severity"].strip().upper())
    if max_sev is None:
        die("the exception file's max_severity %r is not one of %s" % (exc["max_severity"], ", ".join(SEVERITY)))
    try:
        review_by = datetime.date.fromisoformat(exc["review_by"].strip())
    except ValueError:
        die("the exception file's review_by %r is not a YYYY-MM-DD date" % exc["review_by"])
    if today > review_by:
        die("the exception passed its review_by date %s (%s): review the findings and renew the date, or delete scripts/npm-tar-exception.json; the scan refuses until then"
            % (review_by.isoformat(), exc["ruling"]))
    listed = set()
    findings = exc.get("findings")
    if not isinstance(findings, list) or not findings:
        die("the exception file lists no findings")
    for f in findings:
        if not isinstance(f, dict) or not isinstance(f.get("id"), str) or not f["id"].strip():
            die("the exception file has a finding with no id: %r" % (f,))
        listed.add(f["id"].strip())
        if isinstance(f.get("alias"), str) and f["alias"].strip():
            listed.add(f["alias"].strip())

    accepted = []
    refused = []
    for res in report.get("Results") or []:
        target = res.get("Target", "?")
        for v in res.get("Vulnerabilities") or []:
            p = (v.get("PkgPath") or "").lstrip("/")
            line = "%s %s %s %s in %s (%s)" % (v.get("Severity"), v.get("VulnerabilityID"), v.get("PkgName"),
                                               v.get("InstalledVersion"), p or target, v.get("FixedVersion"))
            why = unaccepted(v, p, pkg, root, installed, max_sev, listed)
            if why:
                refused.append("%s: %s" % (line, why))
            else:
                accepted.append((v, line))
        for kind in ("Secrets", "Misconfigurations", "Licenses"):
            for f in res.get(kind) or []:
                refused.append("%s in %s: %s" % (kind[:-1].lower(), target, f.get("RuleID") or f.get("ID") or f.get("Name") or f.get("Title")))

    if refused:
        for line in refused:
            print("refused: " + line)
        die("%d finding(s) outside the exception's listed findings in npm's bundled %s %s; only those are excepted" % (len(refused), pkg, installed))
    if not accepted:
        print("trivy-npm-tar-exception: no finding in npm's bundled %s; the exception is unused and can be deleted" % pkg)
        return

    # Has the exception expired? Any npm release whose tar range starts at a
    # version that fixes one of the accepted findings ends it.
    try:
        if packument:
            meta = json.load(open(packument))
        else:
            req = urllib.request.Request(exc["registry"], headers={"Accept": "application/vnd.npm.install-v1+json"})
            with urllib.request.urlopen(req, timeout=60) as r:
                meta = json.load(r)
        versions = meta["versions"]
    except Exception as e:  # noqa: BLE001 - any failure fails closed
        die("cannot read npm's releases from the registry (%s); the exception cannot be checked, so the scan refuses" % e)
    fixes = []
    for nv, m in versions.items():
        if "-" in nv or ver(nv) is None:
            continue
        lo = lowest(((m or {}).get("dependencies") or {}).get(pkg))
        if lo is None:
            continue
        hit = [v.get("VulnerabilityID") for v, _ in accepted if fixed_by(lo, v.get("FixedVersion"))]
        if hit:
            fixes.append((ver(nv), nv, m["dependencies"][pkg], hit))
    if fixes:
        fixes.sort()
        _, nv, rng, hit = fixes[0]
        die("npm %s declares %s %s, which fixes %s: the exception has expired; move the Node and npm pins (scripts/tool-pins.sh) to a release that bundles it and delete scripts/npm-tar-exception.json"
            % (nv, pkg, rng, ", ".join(hit)))
    for _, line in accepted:
        print("excepted: " + line)
    print("trivy-npm-tar-exception: %d finding(s) in npm's bundled %s excepted; no npm release bundles a fix yet (%s)"
          % (len(accepted), pkg, exc["watch"]))


main()
