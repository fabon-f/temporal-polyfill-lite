import tzdata from "tzdata" with { type: "json" };
import { assert, describe, expect, test } from "vitest";
import { millisecondsPerDay, nanosecondsPerMilliseconds } from "./constants.ts";
import {
	addNanosecondsToEpochSeconds,
	createEpochNanosecondsFromEpochMilliseconds,
} from "./epochNanoseconds.ts";
import {
	getOffsetNanosecondsFor,
	getTimeZoneTransition,
	normalizeIanaTimeZoneId,
	type AvailableNamedTimeZoneIdentifier,
	getAvailableNamedTimeZoneIdentifier,
	formatUtcOffsetNanoseconds,
} from "./timeZones.ts";

const ianaTimeZoneIds = Object.keys(tzdata.zones).filter((timeZone) => timeZone !== "Factory");

function dateToEpochNanoseconds(date: Date) {
	return createEpochNanosecondsFromEpochMilliseconds(date.getTime());
}

test.for(ianaTimeZoneIds)("time zone case normalization: %s", (timeZone) => {
	expect(normalizeIanaTimeZoneId(timeZone.toLowerCase())).toEqual(timeZone);
	expect(normalizeIanaTimeZoneId(timeZone.toUpperCase())).toEqual(timeZone);
});

// cf. https://github.com/unicode-org/icu/blob/main/icu4c/source/tools/tzcode/icuzones
const nonIanaTimeZoneIds = [
	// non-IANA zones which are available in Chrome and Node.js
	"ACT",
	"AET",
	"AGT",
	"ART",
	"AST",
	"BET",
	"BST",
	"CAT",
	"CNT",
	"CST",
	"CTT",
	"EAT",
	"ECT",
	"IET",
	"IST",
	"JST",
	"MIT",
	"NET",
	"NST",
	"PLT",
	"PNT",
	"PRT",
	"PST",
	"SST",
	"VST",
	// Removed "SystemV" zones which are still available in Chrome and Node.js
	"SystemV/AST4ADT",
	"SystemV/EST5EDT",
	"SystemV/CST6CDT",
	"SystemV/MST7MDT",
	"SystemV/PST8PDT",
	"SystemV/YST9YDT",
	"SystemV/AST4",
	"SystemV/EST5",
	"SystemV/CST6",
	"SystemV/MST7",
	"SystemV/PST8",
	"SystemV/YST9",
	"SystemV/HST10",
	// Removed zones which are still available in Chrome, Safari, Node.js, and Bun
	"US/Pacific-New",
	"Canada/East-Saskatchewan",
];

test.for(nonIanaTimeZoneIds)(
	"getAvailableNamedTimeZoneIdentifier and non-IANA time zones: %s",
	(nonIanaTimeZoneId) => {
		expect(() => getAvailableNamedTimeZoneIdentifier(nonIanaTimeZoneId)).toThrow(RangeError);
	},
);

test.for(ianaTimeZoneIds)("getAvailableNamedTimeZoneIdentifier and IANA time zones: %s", (id) => {
	expect(() => getAvailableNamedTimeZoneIdentifier(id)).not.toThrow();
});

test("getOffsetNanosecondsFor", () => {
	expect(
		getOffsetNanosecondsFor(
			"Asia/Tokyo" as AvailableNamedTimeZoneIdentifier,
			dateToEpochNanoseconds(new Date("2025-01-01T00:00:00Z")),
		),
	).toEqual(3.24e13);
	expect(
		getOffsetNanosecondsFor(
			"Europe/London" as AvailableNamedTimeZoneIdentifier,
			dateToEpochNanoseconds(new Date("2025-03-30T00:59:59.999Z")),
		),
	).toEqual(0);
	expect(
		getOffsetNanosecondsFor(
			"Europe/London" as AvailableNamedTimeZoneIdentifier,
			dateToEpochNanoseconds(new Date("2025-03-30T01:00:00Z")),
		),
	).toEqual(3.6e12);
});

test("getOffsetNanosecondsFor and sub-minute offset", () => {
	expect(
		getOffsetNanosecondsFor(
			"Africa/Monrovia" as AvailableNamedTimeZoneIdentifier,
			dateToEpochNanoseconds(new Date("1970-01-01T00:00:00Z")),
		),
	).toEqual(-2.67e12);
});

test("getOffsetNanosecondsFor and far-past", () => {
	// historical data which isn't accurate and can change, but definitely from -24 to 24 hours
	expect(
		Math.abs(
			getOffsetNanosecondsFor(
				"Asia/Tokyo" as AvailableNamedTimeZoneIdentifier,
				dateToEpochNanoseconds(new Date("-001000-01-01T00:00:00Z")),
			),
		),
	).toBeLessThan(millisecondsPerDay * nanosecondsPerMilliseconds);
});

describe("getTimeZoneTransition", () => {
	test("forward searching", () => {
		const transition1 = dateToEpochNanoseconds(new Date("2025-03-30T01:00:00Z"));
		const transition2 = dateToEpochNanoseconds(new Date("2025-10-26T01:00:00Z"));
		expect(
			getTimeZoneTransition(
				"Europe/London" as AvailableNamedTimeZoneIdentifier,
				addNanosecondsToEpochSeconds(transition1, -1),
				1,
			),
		).toEqual(transition1);
		expect(
			getTimeZoneTransition("Europe/London" as AvailableNamedTimeZoneIdentifier, transition1, 1),
		).toEqual(transition2);
		expect(
			getTimeZoneTransition(
				"Europe/London" as AvailableNamedTimeZoneIdentifier,
				addNanosecondsToEpochSeconds(transition1, 1),
				1,
			),
		).toEqual(transition2);
	});

	test("forward searching in far future", () => {
		const timeZoneWithRegularDst = "America/New_York" as AvailableNamedTimeZoneIdentifier;
		const timeZoneWithoutRegularDst = "Asia/Tokyo" as AvailableNamedTimeZoneIdentifier;
		expect(
			getTimeZoneTransition(
				timeZoneWithRegularDst,
				dateToEpochNanoseconds(new Date("+200000-01-01T00:00:00Z")),
				1,
			),
		).not.toBeNull();
		expect(
			getTimeZoneTransition(
				timeZoneWithoutRegularDst,
				dateToEpochNanoseconds(new Date("+200000-01-01T00:00:00Z")),
				1,
			),
		).toBeNull();
	});

	test("forward searching across the search horizon", () => {
		// Forward searches stop ten years from now; one that starts between the last transition
		// before that horizon and the horizon itself must still find the next transition.
		// Thirty transitions of London take about fifteen years, past the horizon.
		let transition = dateToEpochNanoseconds(new Date());
		for (let i = 0; i < 30; i++) {
			const next = getTimeZoneTransition(
				"Europe/London" as AvailableNamedTimeZoneIdentifier,
				transition,
				1,
			);
			assert(next !== null, `no transition after the first ${i}`);
			transition = next;
		}
	});

	test("forward searching in far past", () => {
		// Japan has historical offset transition
		expect(
			getTimeZoneTransition(
				"Asia/Tokyo" as AvailableNamedTimeZoneIdentifier,
				dateToEpochNanoseconds(new Date("-200000-01-01T00:00:00Z")),
				1,
			),
		).toEqual(dateToEpochNanoseconds(new Date("1888-01-01T00:00:00+09:00")));
	});

	test("backward searching", () => {
		const transition1 = dateToEpochNanoseconds(new Date("2025-03-30T01:00:00Z"));
		const transition2 = dateToEpochNanoseconds(new Date("2025-10-26T01:00:00Z"));
		expect(
			getTimeZoneTransition(
				"Europe/London" as AvailableNamedTimeZoneIdentifier,
				addNanosecondsToEpochSeconds(transition2, -1),
				-1,
			),
		).toEqual(transition1);
		expect(
			getTimeZoneTransition("Europe/London" as AvailableNamedTimeZoneIdentifier, transition2, -1),
		).toEqual(transition1);
		expect(
			getTimeZoneTransition(
				"Europe/London" as AvailableNamedTimeZoneIdentifier,
				addNanosecondsToEpochSeconds(transition2, 1),
				-1,
			),
		).toEqual(transition2);
	});

	test("backward searching in far future", () => {
		expect(
			getTimeZoneTransition(
				"America/New_York" as AvailableNamedTimeZoneIdentifier,
				dateToEpochNanoseconds(new Date("+200000-01-01T00:00:00Z")),
				-1,
			),
		).not.toBeNull();
		const lastTransitionInJapan = dateToEpochNanoseconds(new Date("1951-09-09T00:00:00+09:00"));
		expect(
			getTimeZoneTransition(
				"Asia/Tokyo" as AvailableNamedTimeZoneIdentifier,
				dateToEpochNanoseconds(new Date("+200000-01-01T00:00:00Z")),
				-1,
			),
		).toEqual(lastTransitionInJapan);
	});

	test("backward searching in far past", () => {
		expect(
			getTimeZoneTransition(
				"America/New_York" as AvailableNamedTimeZoneIdentifier,
				dateToEpochNanoseconds(new Date("-200000-01-01T00:00:00Z")),
				-1,
			),
		).toBeNull();
	});
});

test("formatUtcOffsetNanoseconds", () => {
	expect(formatUtcOffsetNanoseconds(60 * 1e9)).toEqual("+00:01");
	expect(formatUtcOffsetNanoseconds(3600 * 1e9)).toEqual("+01:00");
	expect(formatUtcOffsetNanoseconds(-60 * 1e9)).toEqual("-00:01");
	expect(formatUtcOffsetNanoseconds(-3600 * 1e9)).toEqual("-01:00");
	expect(formatUtcOffsetNanoseconds(1e9)).toEqual("+00:00:01");
	expect(formatUtcOffsetNanoseconds(0)).toEqual("+00:00");
	expect(formatUtcOffsetNanoseconds(-0)).toEqual("+00:00");
});
