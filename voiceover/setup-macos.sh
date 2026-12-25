#!/usr/bin/env bash
#
# Sets up a GitHub-hosted macOS runner for run.js, doing in commands what
# README.md's one-time setup does by hand, then starts VoiceOver. Hosted
# runners have passwordless sudo and System Integrity Protection off, which
# this needs. Don't run it on your own Mac: it grants the shell and osascript
# control of the computer.
#
# The approach is Guidepup's (https://github.com/guidepup/setup), without the
# dependency.

set -euo pipefail

if [[ "$(uname)" != Darwin ]]; then
  echo 'This sets up macOS only.' >&2
  exit 1
fi

if csrutil status | grep -q enabled; then
  echo 'System Integrity Protection is on, so VoiceOver cannot be set up for AppleScript here.' >&2
  exit 1
fi

now=$(date +%s)

# 1. Let the processes a job runs in press keys, read the screen and drive
# System Events, VoiceOver and Safari. Each permission is a row in the
# Transparency, Consent and Control database that macOS would otherwise add
# when a person clicks "Allow". The columns are those of macOS 14 and later.
clients=(
  /bin/bash
  /bin/zsh
  /usr/bin/osascript
  /usr/sbin/screencapture
  /usr/local/opt/runner/runprovisioner.sh
  /usr/local/opt/runner/provisioner/provisioner
  /opt/hca/start_hca.sh
  /opt/hca/hosted-compute-agent
)

rows=()

for client in "${clients[@]}"; do
  for service in kTCCServicePostEvent kTCCServiceAccessibility kTCCServiceSystemPolicyAllFiles kTCCServiceScreenCapture; do
    rows+=("('$service','$client',1,2,3,1,NULL,NULL,NULL,'UNUSED',NULL,0,$now,NULL,NULL,'UNUSED',$now)")
  done

  for app in com.apple.systemevents com.apple.VoiceOver com.apple.Safari; do
    rows+=("('kTCCServiceAppleEvents','$client',1,2,3,1,NULL,NULL,0,'$app',NULL,NULL,$now,NULL,NULL,'UNUSED',$now)")
  done
done

query="BEGIN IMMEDIATE;
INSERT INTO access (service,client,client_type,auth_value,auth_reason,auth_version,csreq,policy_id,indirect_object_identifier_type,indirect_object_identifier,indirect_object_code_identity,flags,last_modified,pid,pid_version,boot_uuid,last_reminded)
VALUES $(IFS=,; echo "${rows[*]}")
ON CONFLICT DO UPDATE SET auth_value=excluded.auth_value,auth_reason=excluded.auth_reason,auth_version=excluded.auth_version,flags=excluded.flags,last_modified=excluded.last_modified;
COMMIT;"

sudo sqlite3 -bail "$HOME/Library/Application Support/com.apple.TCC/TCC.db" "$query"

# The system-wide database usually can't be written, and the user's is enough.
sudo sqlite3 -bail '/Library/Application Support/com.apple.TCC/TCC.db' "$query" || true

# 2. "Allow VoiceOver to be controlled with AppleScript", and no welcome
# screen or dictation prompt to take focus.
voiceover_defaults() {
  defaults write com.apple.VoiceOver4/default SCREnableAppleScript -bool true
  defaults write com.apple.VoiceOverTraining doNotShowSplashScreen -bool true
  defaults write com.apple.HIToolbox AppleDictationAutoEnable -bool false
}

voiceover_defaults
sudo sh -c 'printf a > /private/var/db/Accessibility/.VoiceOverAppleScriptEnabled'

# 3. Keyboard navigation, and Safari's "Press Tab to highlight each item on a
# webpage", so Tab reaches buttons and links as the scripts expect. Safari has
# kept that one under a few names. The last is what it reads now, and with
# only the others Tab skips links.
defaults write NSGlobalDomain AppleKeyboardUIMode -int 2
defaults write com.apple.Safari WebKitTabToLinksPreferenceKey -bool true
defaults write com.apple.Safari com.apple.Safari.ContentPageGroupIdentifier.WebKit2TabsToLinks -bool true
defaults write com.apple.Safari WebKitPreferences.tabFocusesLinks -bool true

# 4. Open Safari on the page. Its first launch is slow, and VoiceOver was
# seen to stop when Safari first opened under it, so Safari opens first.
open -a Safari "${1:-http://localhost:6010/}"
sleep 10

# 5. Start VoiceOver. The first start writes its local preferences, which
# can reset the AppleScript setting, so it's started, stopped, set again and
# started for good.
starter=/System/Library/CoreServices/VoiceOver.app/Contents/MacOS/VoiceOverStarter
preferences="$HOME/Library/Group Containers/group.com.apple.VoiceOver/Library/Preferences/com.apple.VoiceOver4.local.plist"

if [[ ! -f "$preferences" ]]; then
  "$starter"

  for _ in {1..30}; do
    [[ -f "$preferences" ]] && break
    sleep 1
  done

  pkill -f 'VoiceOver.app/Contents/MacOS/VoiceOver' || true
  sleep 2
  voiceover_defaults
fi

"$starter"

# VoiceOver answers AppleScript once it's ready.
for _ in {1..30}; do
  if osascript -e 'tell application "VoiceOver" to get content of last phrase' > /dev/null 2>&1; then
    echo 'VoiceOver is on and answers AppleScript.'
    echo "macOS $(sw_vers -productVersion), Safari $(defaults read /Applications/Safari.app/Contents/Info CFBundleShortVersionString)"
    pgrep -lf VoiceOver
    exit 0
  fi

  sleep 1
done

echo 'VoiceOver did not answer AppleScript.' >&2
exit 1
