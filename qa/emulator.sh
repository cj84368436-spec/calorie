#!/usr/bin/env bash
set -euo pipefail
mkdir -p results
pkg=app.calorie.plate
collect() {
  adb logcat -d -b crash > results/crash.txt || true
  adb exec-out screencap -p > results/last.png || true
  adb pull "/sdcard/Android/data/$pkg/files/." results/ || true
}
trap collect EXIT
adb install -t apks/app.apk
adb install -t apks/test.apk
adb logcat -c
args=()
adb shell am instrument -w "${args[@]}" "$pkg.test/androidx.test.runner.AndroidJUnitRunner" | tee results/junit.txt
# am instrument can exit 0 on a failed assertion.
grep -Eq '^OK \(1 test\)' results/junit.txt
