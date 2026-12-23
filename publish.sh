#!/usr/bin/env sh
# Local publishing helper for hummingbun and create-hummingbun.

set -eu

cd "$(dirname "$0")"

fail() {
  printf 'error: %s\n' "$1" >&2
  exit 1
}

require() {
  command -v "$1" >/dev/null 2>&1 || fail "missing required command: $1"
}

get_version() {
  bun -e '
    import { readFileSync } from "fs";
    const pkg = JSON.parse(readFileSync(process.argv[1], "utf8"));
    if (typeof pkg.version !== "string") {
      console.error("no version field in " + process.argv[1]);
      process.exit(1);
    }
    process.stdout.write(pkg.version);
  ' "$1"
}

set_version() {
  bun -e '
    import { readFileSync, writeFileSync } from "fs";
    const [file, version] = process.argv.slice(1);
    const source = readFileSync(file, "utf8");
    const pattern = /("version"\s*:\s*")[^"]*(")/;
    if (!pattern.test(source)) {
      console.error("no version field in " + file);
      process.exit(1);
    }
    writeFileSync(file, source.replace(pattern, "$1" + version + "$2"));
  ' "$1" "$2"
}

is_semver() {
  bun -e '
    const re = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
    process.exit(re.test(process.argv[1]) ? 0 : 1);
  ' "$1"
}

version_gt() {
  bun -e 'process.exit(Bun.semver.order(process.argv[1], process.argv[2]) > 0 ? 0 : 1)' "$1" "$2"
}

version_gte() {
  bun -e 'process.exit(Bun.semver.order(process.argv[1], process.argv[2]) >= 0 ? 0 : 1)' "$1" "$2"
}

next_patch() {
  bun -e '
    const core = process.argv[1].split("+")[0].split("-")[0].split(".").map(Number);
    process.stdout.write([core[0], core[1], core[2] + 1].join("."));
  ' "$1"
}

npm_latest() {
  npm view "$1" version 2>/dev/null || true
}

npm_is_published() {
  npm view "$1@$2" version >/dev/null 2>&1
}

# Ask for the next version. Prompts go to stderr so the chosen version can be
# captured from stdout.
prompt_version() {
  pv_label=$1
  pv_package=$2
  pv_current=$3
  pv_default=$4
  pv_require_new=$5
  pv_latest=$6

  while :; do
    printf 'Next version for %s (current %s) [%s]: ' "$pv_label" "$pv_current" "$pv_default" >&2
    if ! IFS= read -r pv_answer; then
      printf '\n' >&2
      exit 1
    fi
    pv_answer=${pv_answer:-$pv_default}

    if ! is_semver "$pv_answer"; then
      printf '  "%s" is not a valid semver version.\n' "$pv_answer" >&2
      continue
    fi
    if [ "$pv_require_new" = yes ]; then
      if ! version_gt "$pv_answer" "$pv_current"; then
        printf '  Version must be greater than %s.\n' "$pv_current" >&2
        continue
      fi
    elif ! version_gte "$pv_answer" "$pv_current"; then
      printf '  Version must not be lower than %s.\n' "$pv_current" >&2
      continue
    fi
    if [ -n "$pv_latest" ] && ! version_gt "$pv_answer" "$pv_latest"; then
      printf '  Version must be greater than npm latest %s.\n' "$pv_latest" >&2
      continue
    fi
    if npm_is_published "$pv_package" "$pv_answer"; then
      printf '  %s@%s is already published on npm.\n' "$pv_package" "$pv_answer" >&2
      continue
    fi

    printf '%s\n' "$pv_answer"
    return 0
  done
}

require bun
require npm

printf 'Checking npm authentication...\n' >&2
npm whoami >/dev/null || fail "npm is not authenticated or the registry is unreachable"

hummingbun_current=$(get_version package.json)
create_current=$(get_version create/package.json)
hummingbun_latest=$(npm_latest hummingbun)
create_latest=$(npm_latest create-hummingbun)

printf '\nCurrent versions\n' >&2
printf '  hummingbun         local %s  npm %s\n' "$hummingbun_current" "${hummingbun_latest:-unknown}" >&2
printf '  create-hummingbun  local %s  npm %s\n\n' "$create_current" "${create_latest:-unknown}" >&2

# hummingbun: keep the local version when it is not published yet, otherwise
# bump past what is already on npm.
if npm_is_published hummingbun "$hummingbun_current"; then
  hummingbun_require_new=yes
elif [ -n "$hummingbun_latest" ] && ! version_gt "$hummingbun_current" "$hummingbun_latest"; then
  hummingbun_require_new=yes
else
  hummingbun_require_new=no
fi

hummingbun_base=$hummingbun_current
if [ -n "$hummingbun_latest" ] && version_gt "$hummingbun_latest" "$hummingbun_base"; then
  hummingbun_base=$hummingbun_latest
fi
if [ "$hummingbun_require_new" = yes ]; then
  hummingbun_default=$(next_patch "$hummingbun_base")
else
  hummingbun_default=$hummingbun_current
fi

hummingbun_next=$(prompt_version "hummingbun" "hummingbun" "$hummingbun_current" "$hummingbun_default" "$hummingbun_require_new" "$hummingbun_latest")

# create-hummingbun is bumped on every release.
create_base=$create_current
if [ -n "$create_latest" ] && version_gt "$create_latest" "$create_base"; then
  create_base=$create_latest
fi
create_default=$(next_patch "$create_base")

create_next=$(prompt_version "create-hummingbun" "create-hummingbun" "$create_current" "$create_default" yes "$create_latest")

printf '\nAbout to publish:\n' >&2
printf '  hummingbun@%s\n' "$hummingbun_next" >&2
printf '  create-hummingbun@%s\n' "$create_next" >&2
printf 'Continue? [y/N] ' >&2
if ! IFS= read -r confirm; then
  printf '\n' >&2
  exit 1
fi
case "$confirm" in
  y|Y|yes|YES) ;;
  *) printf 'Aborted.\n' >&2; exit 0 ;;
esac

if [ "$hummingbun_next" != "$hummingbun_current" ]; then
  set_version package.json "$hummingbun_next"
  printf 'Updated package.json to %s\n' "$hummingbun_next"
fi
if [ "$create_next" != "$create_current" ]; then
  set_version create/package.json "$create_next"
  printf 'Updated create/package.json to %s\n' "$create_next"
fi

printf '\nBuilding create-hummingbun CLI...\n'
(cd create && bun run prepublishOnly)

printf '\nPublishing hummingbun@%s...\n' "$hummingbun_next"
npm publish

printf '\nPublishing create-hummingbun@%s...\n' "$create_next"
(cd create && npm publish)

printf '\nPublished hummingbun@%s and create-hummingbun@%s\n' "$hummingbun_next" "$create_next"
