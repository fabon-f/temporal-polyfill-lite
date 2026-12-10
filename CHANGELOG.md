# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## 1.0.3 (2026-12-10)

### Fixed

- Make the polyfill resilient to prototype pollution ([#57](https://github.com/fabon-f/temporal-polyfill-lite/pull/57)).
	- Additional `Object.prototype` properties do not affect the polyfill's behavior, but removing or modifying built-in methods and properties still breaks the polyfill.

## 1.0.2 (2026-11-15)

### Changed

- Preserve the names of class expressions for Temporal and Intl classes during the build process, instead of setting the names manually ([#53](https://github.com/fabon-f/temporal-polyfill-lite/pull/53)).
	- This is not a breaking change for most users, but it may affect a small number of users who minify the polyfill and depend on the `name` property of Temporal classes or `Intl.DurationFormat`.

### Fixed

- Fall back to UTC when the system time zone cannot be retrieved ([#55](https://github.com/fabon-f/temporal-polyfill-lite/pull/55)).

## 1.0.1 (2026-11-09)

### Changed

- Improve performance of `Temporal.ZonedDateTime.prototype.getTimeZoneTransition` when the `ZonedDateTime` represents a recent date ([#48](https://github.com/fabon-f/temporal-polyfill-lite/pull/48))

### Fixed

- Reject the `Canada/East-Saskatchewan` time zone ID, which was removed from the IANA Time Zone Database, during `Temporal.ZonedDateTime` construction ([#49](https://github.com/fabon-f/temporal-polyfill-lite/pull/49))

## 1.0.0 (2026-10-21)

### Changed

- **BREAKING**: Stop overwriting native Temporal implementations in `temporal-polyfill-lite/global` and `temporal-polyfill-lite/calendars-full/global` entry points ([#47](https://github.com/fabon-f/temporal-polyfill-lite/pull/47)).
- Implement a workaround for Temporal specification issues in rare edge cases by throwing `RangeError` instead of returning dubious results ([#46](https://github.com/fabon-f/temporal-polyfill-lite/pull/46)).

### Fixed

- Fix a bug in `Temporal.ZonedDateTime.prototype.getTimeZoneTransition` with future DST transitions ([#44](https://github.com/fabon-f/temporal-polyfill-lite/pull/44)).

## 0.4.3 (2026-09-02)

### Fixed

- Correctly handle time zone aliases in `Temporal.ZonedDateTime.prototype.equals` on JavaScriptCore-based environments (such as Safari and Bun), provided that a native `Temporal` implementation is available ([#43](https://github.com/fabon-f/temporal-polyfill-lite/pull/43)).

## 0.4.2 (2026-06-29)

### Changed

- Keep original input in the error message for duration parsing; previously, the input string was accidentally converted to lowercase ([#39](https://github.com/fabon-f/temporal-polyfill-lite/pull/39)).

### Fixed

- Make `Intl.DurationFormat` spec-compliant ([#41](https://github.com/fabon-f/temporal-polyfill-lite/pull/41)).

## 0.4.1 (2026-06-21)

### Changed

- Slightly reduce bundle size.

## 0.4.0 (2026-05-25)

### Changed

- **BREAKING**: Reflect normative changes approved in the May 2026 TC39 meeting ([#34](https://github.com/fabon-f/temporal-polyfill-lite/pull/34), [#35](https://github.com/fabon-f/temporal-polyfill-lite/pull/35)).
- Improve error messages ([#36](https://github.com/fabon-f/temporal-polyfill-lite/pull/36)).

### Fixed

- Remove extra observable `[[GetOwnProperty]]` calls in the `Intl.DateTimeFormat` constructor ([#33](https://github.com/fabon-f/temporal-polyfill-lite/pull/33)).

## 0.3.6 (2026-05-07)

### Fixed

- Stop implementing `formatRange` and `formatRangeToParts` on `Intl.DateTimeFormat` in legacy browsers that lack native support for them, ensuring feature detection works correctly ([#32](https://github.com/fabon-f/temporal-polyfill-lite/pull/32)).

## 0.3.5 (2026-04-20)

### Fixed

- Fix incorrect order of observable operations for options object in the `Intl.DateTimeFormat` constructor ([#28](https://github.com/fabon-f/temporal-polyfill-lite/pull/28)).
- Fix types for `Intl` when the polyfill is used as a ponyfill ([#29](https://github.com/fabon-f/temporal-polyfill-lite/pull/29)).

## 0.3.4 (2026-04-14)

### Fixed

- Fix discrepancy in date-time formatting between timestamps and Temporal objects in `Intl.DateTimeFormat` ([#27](https://github.com/fabon-f/temporal-polyfill-lite/pull/27)).

## 0.3.3 (2026-03-21)

### Added

- Introduce opt-in cache for system time zone ID ([#22](https://github.com/fabon-f/temporal-polyfill-lite/pull/22)).

### Fixed

- Fix bugs related to extreme dates in the `persian` calendar ([#23](https://github.com/fabon-f/temporal-polyfill-lite/pull/23)).

## 0.3.2 (2026-03-12)

### Changed

- Implement out-of-bounds checks in `Temporal.PlainMonthDay` construction for non-ISO calendars ([#21](https://github.com/fabon-f/temporal-polyfill-lite/pull/21)).

### Fixed

- Fix a bug caused by extreme `year` field values during `Temporal.PlainMonthDay` construction ([#20](https://github.com/fabon-f/temporal-polyfill-lite/pull/20)).

## 0.3.1 (2026-03-07)

### Fixed

- Fix incorrect `sideEffects` package setting that caused bundling issues ([#19](https://github.com/fabon-f/temporal-polyfill-lite/pull/19)).

## 0.3.0 (2026-03-07)

### Added

- Add support for non-ISO calendars ([#6](https://github.com/fabon-f/temporal-polyfill-lite/issues/6)).

### Changed

- **BREAKING**: Make type definitions compatible with TypeScript 6.0; stop exporting types to the global namespace when importing `temporal-polyfill-lite/global` ([#17](https://github.com/fabon-f/temporal-polyfill-lite/pull/17)).

## 0.2.3 (2026-03-04)

### Fixed

- Fix incorrect rounding of durations in edge cases ([#14](https://github.com/fabon-f/temporal-polyfill-lite/pull/14)).

## 0.2.2 (2026-02-09)

### Fixed

- Fix a bug caused by improper minification that caused `new Intl.DateTimeFormat()` to throw a `TypeError` ([#5](https://github.com/fabon-f/temporal-polyfill-lite/pull/5)).

## 0.2.1 (2026-02-06)

### Changed

- Improve performance for `ZonedDateTime` ([#3](https://github.com/fabon-f/temporal-polyfill-lite/pull/3), [e9b5cbf](https://github.com/fabon-f/temporal-polyfill-lite/commit/e9b5cbf3e06cd1db24c086ec5b41f7c5faf5861e)).
- Improve error messages ([94990ad](https://github.com/fabon-f/temporal-polyfill-lite/commit/94990adca9052a785db16f74716cccf653f51a83)).

### Fixed

- Stop displaying fractional seconds for date classes in `Intl.DateTimeFormat` ([#2](https://github.com/fabon-f/temporal-polyfill-lite/pull/2)).

## 0.2.0 (2026-01-30)

### Changed

- **BREAKING**: Reflect a normative change that disallows adding weeks, days, and time units to `PlainYearMonth` ([#1](https://github.com/fabon-f/temporal-polyfill-lite/pull/1)).
- Stop mangling function names in the production build for better stack traces ([14a367e](https://github.com/fabon-f/temporal-polyfill-lite/commit/14a367e7392b06324bf1844316be4a0b43e6a531)).

## 0.1.0 (2026-01-25)

### Added

- Initial release including everything
