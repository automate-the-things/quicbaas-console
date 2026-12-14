# shellcheck shell=sh
# web-core-pins: v1.1. Copy to scripts/core-pins.sh in a web project and set
# the values (handbook software/conventions/gui-projects.md §3). The core
# project's server release the e2e tests run against. The core SDK packages
# are pinned in each unit's package.json and package-lock.json, not here.
#
# CORE_REPO              <owner>/<repository> of the core project
# CORE_SERVER_VERSION    the core release, without its v; `none` while the
#                        core project publishes no server release (the e2e
#                        job then skips, with that one reason)
# CORE_SERVER_ASSET      the release asset's file name, one of
#                          <anything>-<version>-linux-amd64.tar.gz, unpacked
#                            into .core/server
#                          <binary>-<version>-linux-amd64, a bare binary,
#                            installed as .core/server/<binary>
# CORE_SERVER_SHA256_X64 SHA-256 of that asset, from the release's .sha256
#                        asset; empty with `none`

export CORE_REPO=automate-the-things/go-quicbaas
export CORE_SERVER_VERSION=0.16.2-alpha
export CORE_SERVER_ASSET="quicbaasd-${CORE_SERVER_VERSION}-linux-amd64"
export CORE_SERVER_SHA256_X64=5de4abe282ff9ed1d94dc6670b9621ec9b10465ef18af206f27f88fbdcf81b67
