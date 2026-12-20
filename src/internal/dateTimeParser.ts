import { isValidIsoDate } from "../PlainDate.ts";
import { createTimeRecord, type TimeRecord } from "../PlainTime.ts";
import { assert, assertNotUndefined } from "./assertion.ts";
import { nanosecondsPerMinute } from "./constants.ts";
import { toNumber } from "./ecmascript.ts";
import { parseError } from "./errorMessages.ts";
import { clamp, divFloor } from "./math.ts";
import { asciiLowerCase } from "./string.ts";
import { mapUnlessUndefined, throwRangeError } from "./utils.ts";

/**
 * A, B, C -> A | A B | A B C
 */
function optionalChain(patterns: string[]): string {
	return patterns.reduceRight((prev, current) => {
		return `${current}(?:${prev})?`;
	});
}

function join(pattern: string, separator: string): string {
	return `${pattern}(?:${separator}${pattern})*`;
}

function createRegExp(pattern: string): RegExp {
	return RegExp(`^(?:${pattern})$`);
}

const dateYear = "\\d{4}|[-+]\\d{6}";
const dateMonth = "0[1-9]|1[0-2]";
const dateDay = "0[1-9]|[12]\\d|30|31";
const hour = "[01]\\d|2[0-3]";
const minuteSecond = "[0-5]\\d";
const timeSecond = "[0-5]\\d|60";

const date = `(?<a>${dateYear})(?<x>-?)(?<b>${dateMonth})\\k<x>(?<c>${dateDay})`;

const time = optionalChain([
	`(?<d>${hour})`,
	`(?<y>:?)(?<e>${minuteSecond})`,
	`\\k<y>(?<f>${timeSecond})`,
	"[.,](?<g>\\d{1,9})",
]);

const utcOffsetWithSubMinute = optionalChain([
	`([+-])(${hour})`,
	`(?<z>:?)(${minuteSecond})`,
	`\\k<z>(${minuteSecond})`,
	"[.,](\\d{1,9})",
]);

const dateTime = optionalChain([date, `[ tT]${time}`, `(?<h>${utcOffsetWithSubMinute})`]);
const dateSpecYearMonth = `(?<l>${dateYear})-?(?<m>${dateMonth})`;
const dateSpecMonthDay = `(?:--)?(?<m>${dateMonth})-?(?<n>${dateDay})`;

const dateTimeUtcOffset = `(?<h>${utcOffsetWithSubMinute})|(?<i>[zZ])`;

const utcOffsetTimeZoneIdentifier = `([+-])(${hour})(?::?(${minuteSecond}))?`;
const timeZoneIANAName = join("[a-zA-Z._][a-zA-Z._+-\\d]*", "\\/");
const timeZoneIdentifier = `${utcOffsetTimeZoneIdentifier}|${timeZoneIANAName}`;
const timeZoneAnnotation = `\\[!?(?<j>${timeZoneIdentifier})\\]`;

const annotationKey = "[a-z_][a-z\\d_-]*";
const annotationValue = join("[a-zA-Z\\d]+", "-");
const annotation = `\\[(!)?(${annotationKey})=(${annotationValue})\\]`;
const annotations = `(?<k>(${annotation})*)`;
const annotationRegExp = RegExp(annotation, "g");

export const temporalZonedDateTimeStringRegExp = createRegExp(
	`${optionalChain([date, `[ tT]${time}`, dateTimeUtcOffset])}${timeZoneAnnotation}${annotations}`,
);
export const temporalDateTimeStringRegExp = createRegExp(
	`${dateTime}(?:${timeZoneAnnotation})?${annotations}`,
);
export const temporalInstantStringRegExp = createRegExp(
	`${date}[ tT]${time}(?:${dateTimeUtcOffset})(?:${timeZoneAnnotation})?${annotations}`,
);
export const temporalTimeStringRegExp = createRegExp(
	`(${date}[ tT]|[tT]?)${time}(?<h>${utcOffsetWithSubMinute})?(?:${timeZoneAnnotation})?${annotations}`,
);
export const temporalMonthDayStringRegExp = createRegExp(
	`(${dateTime}|${dateSpecMonthDay})(?:${timeZoneAnnotation})?${annotations}`,
);
export const temporalYearMonthStringRegExp = createRegExp(
	`(${dateTime}|${dateSpecYearMonth})(?:${timeZoneAnnotation})?${annotations}`,
);

const ambiguousTemporalTimeStringRegExp = [
	createRegExp(`${dateSpecMonthDay}(${timeZoneAnnotation})?(${annotation})*`),
	createRegExp(`${dateSpecYearMonth}(${timeZoneAnnotation})?(${annotation})*`),
];

function isAmbiguousTemporalTimeString(isoString: string): boolean {
	return ambiguousTemporalTimeStringRegExp.some((regexp) =>
		isSemanticallyValid(isoString.match(regexp)?.groups),
	);
}

const timeZoneIdentifierRegExp = createRegExp(timeZoneIdentifier);
export function isTimeZoneIdentifier(timeZone: string): boolean {
	return timeZoneIdentifierRegExp.test(timeZone);
}

interface IsoStringTimeZoneParseRecord {
	$z: boolean;
	$offsetString: string | undefined;
	$timeZoneAnnotation: string | undefined;
}

interface IsoDateTimeParseRecord {
	$year: number | undefined;
	$month: number;
	$day: number;
	/** `undefined` means `START-OF-DAY` */
	$time: TimeRecord | undefined;
	$timeZone: IsoStringTimeZoneParseRecord;
	$calendar: string | undefined;
}

/** "Static Semantics: Early Errors" */
function isSemanticallyValid(matchedGroups: Record<string, string> | undefined): boolean {
	return (
		!!matchedGroups &&
		(matchedGroups["a"] || matchedGroups["l"]) !== "-000000" &&
		(!matchedGroups["a"] ||
			isValidIsoDate(
				toNumber(matchedGroups["a"]),
				toNumber(matchedGroups["b"]),
				toNumber(matchedGroups["c"]),
			)) &&
		(!matchedGroups["n"] ||
			isValidIsoDate(1972, toNumber(matchedGroups["m"]), toNumber(matchedGroups["n"])))
	);
}

/** `ParseISODateTime` */
export function parseIsoDateTime(
	isoString: string,
	allowedFormats: RegExp[],
): IsoDateTimeParseRecord {
	for (const format of allowedFormats) {
		const result = isoString.match(format);
		if (
			!result ||
			!isSemanticallyValid(result.groups!) ||
			(format === temporalTimeStringRegExp && isAmbiguousTemporalTimeString(isoString))
		) {
			continue;
		}
		const matchedGroups = result.groups;
		assertNotUndefined(matchedGroups);
		const nanoseconds = toNumber((matchedGroups["g"] || "").padEnd(9, "0"));

		let calendar: string | undefined;
		let calendarWasCritical = false;
		for (const [, criticalFlag, key, value] of (matchedGroups["k"] || "").matchAll(
			annotationRegExp,
		)) {
			if (key === "u-ca") {
				if (!calendar) {
					calendar = value;
					// `calendarWasCritical` is always `false` here
					calendarWasCritical = !!criticalFlag;
				} else if (criticalFlag || calendarWasCritical) {
					throwRangeError(parseError(isoString));
				}
			} else if (criticalFlag) {
				// unknown annotation with critical flag
				throwRangeError(parseError(isoString));
			}
		}

		if (matchedGroups["m"]) {
			if (calendar && asciiLowerCase(calendar) !== "iso8601") {
				throwRangeError(parseError(isoString));
			}
		}

		return {
			$year: mapUnlessUndefined(matchedGroups["a"] || matchedGroups["l"], toNumber),
			$month: toNumber(matchedGroups["b"] || matchedGroups["m"] || 1),
			$day: toNumber(matchedGroups["c"] || matchedGroups["n"] || 1),
			$time: mapUnlessUndefined(matchedGroups["d"], (hourPart) =>
				createTimeRecord(
					toNumber(hourPart),
					toNumber(matchedGroups["e"] || 0),
					clamp(toNumber(matchedGroups["f"] || 0), 0, 59),
					divFloor(nanoseconds, 1e6),
					divFloor(nanoseconds % 1e6, 1e3),
					nanoseconds % 1e3,
				),
			),
			$timeZone: {
				$z: !!matchedGroups["i"],
				$offsetString: matchedGroups["h"],
				$timeZoneAnnotation: matchedGroups["j"],
			},
			$calendar: calendar,
		};
	}
	throwRangeError(parseError(isoString));
}

const annotationValueRegExp = createRegExp(annotationValue);

/** `ParseTemporalCalendarString` */
export function parseTemporalCalendarString(item: string): string {
	try {
		return (
			parseIsoDateTime(item, [
				temporalZonedDateTimeStringRegExp,
				temporalDateTimeStringRegExp,
				temporalInstantStringRegExp,
				temporalTimeStringRegExp,
				temporalMonthDayStringRegExp,
				temporalYearMonthStringRegExp,
			]).$calendar || "iso8601"
		);
	} catch {
		if (!annotationValueRegExp.test(item)) {
			throwRangeError(parseError(item));
		}
		return item;
	}
}

const utcOffsetWithSubMinuteRegExp = createRegExp(utcOffsetWithSubMinute);

/** `ParseDateTimeUTCOffset` */
export function parseDateTimeUtcOffset(offset: string): number {
	const result = offset.match(utcOffsetWithSubMinuteRegExp);
	if (!result) {
		throwRangeError(parseError(offset));
	}
	assertNotUndefined(result[1]);
	assertNotUndefined(result[2]);
	// if `offset` comes from the UTC offset, the result will be used only where the appearance of `-0` is fine
	// (`addNanosecondsToEpochSeconds`, `formatUtcOffsetNanoseconds`, or number comparisons).
	// if `offset` comes from the time zone ID, the ID is always canonicalized (not `-00:00`) and thus the result should not be `-0`.
	return (
		toNumber(`${result[1]}1`) *
		(toNumber(result[2]) * 3.6e12 +
			toNumber(result[4] || 0) * nanosecondsPerMinute +
			toNumber(result[5] || 0) * 1e9 +
			toNumber((result[6] || "").padEnd(9, "0")))
	);
}

export function hasUtcOffsetSubMinuteParts(offset: string): boolean {
	const result = offset.match(utcOffsetWithSubMinuteRegExp);
	assert(result !== null);
	return !!result[5];
}
