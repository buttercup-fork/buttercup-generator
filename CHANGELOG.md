# Buttercup Generator Changelog

## Unreleased

 * Prepared for GitHub (`buttercup-fork`): the README installs from git and drops the Travis and npm badges, `package.json` points `repository`, `bugs` and `homepage` at the fork (and no longer lists `buttercup.pw`), and the workflow runs on branch pushes only (tags start no run)
 * **Breaking** (building from source): requires NodeJS 22 or newer (`engines`)
 * No runtime dependencies: `deep-freeze` is replaced by `Object.freeze` on the character sets and on each set (still frozen at both levels)
 * Dev tooling: mocha 5 → 12, prettier 1 → 3 (code reformatted, `prettier-check` dropped), coverage with `c8`, lint-staged 10 → 16, husky 5 → 4 (the version whose `package.json` hook config the repo uses), `np` removed; `npm audit` clean
 * CI: a GitHub Actions workflow (also run by the fork's Forgejo) runs the unit tests on Node 22 and 24 and checks formatting. The Travis config (Node 12 and 14) is removed
 * Word passwords use the 8,192-word list (Orchard Street Medium, prepared upstream as `words2.json` but never switched on) instead of the 1,700-word one: 13 bits per word instead of 10.7, so 4 words give 52 bits instead of 43. Words are 3 to 10 letters, a to z. The old list is removed
 * Fix biased passwords: the last character of every set (`Z`, `z`, `9`, `-`, ...) and the last word of the list never came out. Random numbers are now uniform over both bounds (rejection sampling over `crypto.getRandomValues`), which replaces `brorand`
 * Character sets are now picked exactly as often as their frequency says (the first set got one extra share, the last one less: `_-` came out 2.4% of the time instead of 7%)
 * Pick the character sets for a password in one batch instead of one per round, so long passwords (around 1,000 characters and up) no longer fail with `MAX_RETRIES`
 * "No repeating sets" now really keeps two characters of the same set apart, also where one batch of sets meets the next
 * "No repeating characters" (the default) no longer draws the whole password again whenever two neighbours are equal: only the clashing character, with its set, is drawn again. Before, settings desktop offers failed with `MAX_RETRIES` often (defaults plus Space 4 to 16 % of the time, Space plus Digits up to 92 %, Underscore & Dash alone always from 20 characters). Options that can never pass (only one character, such as Space alone, with repeating characters off, or only one set with repeating sets off) are refused at once, still with `MAX_RETRIES`; a one-character password is still allowed (B-666)
 * `generatePassword` always returns a promise: an unknown mode (`BAD_MODE`) and a bad length were thrown synchronously, so a caller that only handled rejections got an uncaught error. A length that is not a whole number from 1 to 4096 characters (or 1 to 256 words) now rejects with the new code `BAD_LENGTH`; before, `0`, `NaN` or a string threw a `TypeError`, and `2.5` gave 3 characters or words (B-670)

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
