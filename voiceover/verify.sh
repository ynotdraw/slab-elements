#!/bin/bash
# Decides the "Verify VoiceOver" check, by watching this workflow run's
# VoiceOver jobs until there's nothing left to wait for. For CI only.
#
# GitHub cancels a job that no Mac picks up in 15 minutes, which says nothing
# about Slab, so that only warns. A job that got a Mac has to succeed.
#
# MAC_LIMIT, in seconds, stops the wait for a Mac sooner. A Mac that comes
# comes within 6 minutes about 9 times in 10. One that comes later still runs
# its job, and a miss still fails the run, but not this check unless it was
# still waiting on another job.

set -eu -o pipefail

mac_limit=${MAC_LIMIT:-}
interval=${POLL_INTERVAL:-30}
polls_without_jobs=0

# Each VoiceOver job's result and name. "late" and "waiting" have no Mac yet.
read_shards() {
  gh api "repos/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/jobs?per_page=100" |
    jq --raw-output --arg limit "$mac_limit" '
      .jobs[]
      | select(.name | startswith("VoiceOver ("))
      | (.runner_name // "") as $mac
      | if .conclusion == "success" then "passed"
        elif .conclusion == "cancelled" and $mac == "" then "no-mac"
        elif .status == "completed" then "failed"
        elif $mac != "" or .status == "in_progress" then "running"
        elif $limit != "" and now - (.created_at | fromdate) >= ($limit | tonumber) then "late"
        else "waiting"
        end + "\t" + .name
    '
}

while true; do
  # GitHub's API can fail for a moment. The job's own timeout ends this if it
  # keeps failing.
  if ! shards=$(read_shards); then
    echo "::warning::Couldn't read the run's jobs. Trying again."
  elif [[ -z "$shards" ]]; then
    # They're created at the same time as this job, so they can be a moment
    # late, but not long.
    polls_without_jobs=$((polls_without_jobs + 1))

    if ((polls_without_jobs == 5)); then
      echo '::error::No VoiceOver jobs ran.'
      exit 1
    fi
  elif ! grep --quiet --extended-regexp '^(running|waiting)' <<< "$shards"; then
    break
  fi

  sleep "$interval"
done

failed=0

while IFS=$'\t' read -r result name; do
  case "$result" in
    passed)
      echo "$name passed."
      ;;
    no-mac)
      echo "::warning::$name never started, because GitHub had no Mac for it. Its components weren't checked. Re-run the failed jobs to try again."
      ;;
    late)
      echo "::warning::$name has waited $((mac_limit / 60)) minutes for a Mac, so this didn't wait for it. Its components weren't checked."
      ;;
    *)
      echo "::error::$name failed. Its summary has what VoiceOver said."
      failed=1
      ;;
  esac
done <<< "$shards"

exit "$failed"
