#!/bin/bash
# Decides the "Verify VoiceOver" check from the workflow run's jobs, as JSON
# from GitHub's API on standard input. For CI only.
#
# GitHub cancels a job that no Mac picks up in 15 minutes, which says nothing
# about Slab, so that only warns. A job that got a Mac has to succeed.

set -eu -o pipefail

shards=$(jq --raw-output '
  .jobs[]
  | select(.name | startswith("VoiceOver ("))
  | if .conclusion == "success" then "passed"
    elif .conclusion == "cancelled" and (.runner_name // "") == "" then "no-mac"
    else "failed"
    end + "\t" + .name
')

if [[ -z "$shards" ]]; then
  echo '::error::No VoiceOver jobs ran.'
  exit 1
fi

failed=0

while IFS=$'\t' read -r result name; do
  case "$result" in
    passed)
      echo "$name passed."
      ;;
    no-mac)
      echo "::warning::$name never started, because GitHub had no Mac for it. Its components weren't checked. Re-run the cancelled jobs to try again."
      ;;
    *)
      echo "::error::$name failed. Its summary has what VoiceOver said."
      failed=1
      ;;
  esac
done <<< "$shards"

exit "$failed"
