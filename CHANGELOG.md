# Buttercup Generator Changelog

## Unreleased

 * Fix biased passwords: the last character of every set (`Z`, `z`, `9`, `-`, ...) and the last word of the list never came out. Random numbers are now uniform over both bounds (rejection sampling over `crypto.getRandomValues`), which replaces `brorand`
 * Character sets are now picked exactly as often as their frequency says (the first set got one extra share, the last one less: `_-` came out 2.4% of the time instead of 7%)
 * Pick the character sets for a password in one batch instead of one per round, so long passwords (around 1,000 characters and up) no longer fail with `MAX_RETRIES`
 * "No repeating sets" now really keeps two characters of the same set apart, also where one batch of sets meets the next

## v2.0.0
_2021-03-18_

 * New RNG core

## v1.2.0
_2018-03-14_

 * Add error codes

## v1.1.0
_2018-03-14_

 * Increase max password retries to 1000 (was 250)

## v1.0.0
_2017-11-05_

 * Initial stable release
