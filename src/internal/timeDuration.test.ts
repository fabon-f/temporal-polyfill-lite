import { describe, expect, test } from "vitest";
import { nanosecondsPerDay, nanosecondsPerHour } from "./constants.ts";
import { roundingModeHalfEven } from "./enum.ts";
import {
	createTimeDurationFromUnit,
	normalize,
	roundTimeDuration,
	type TimeDuration,
} from "./timeDuration.ts";

function fromNanosecondsBigInt(n: bigint) {
	return [
		Number(n / BigInt(nanosecondsPerDay)),
		Number(n % BigInt(nanosecondsPerDay)),
	] as TimeDuration;
}

function daysToNanoseconds(n: number) {
	return BigInt(n * nanosecondsPerDay);
}

test("normalize", () => {
	expect(normalize(1, -nanosecondsPerDay + 1)).toEqual([0, 1]);
	expect(normalize(-1, +nanosecondsPerDay - 1)).toEqual([0, -1]);

	const daysList = [1, 0, -0, -1];
	const nanosecondsList = [2, 1.5, 1, 0.5, 0, -0, -0.5, -1, -1.5 - 2].map(
		(n) => n * nanosecondsPerDay,
	);
	for (const d of daysList) {
		for (const n of nanosecondsList) {
			expect(normalize(d, n)).toEqual(fromNanosecondsBigInt(daysToNanoseconds(d) + BigInt(n)));
		}
	}
});

describe("createTimeDurationFromUnit", () => {
	test("nanoseconds and unsafe integers", () => {
		const nanoseconds = [9007199254713599772327936, -9007199254713599772327936];
		for (const n of nanoseconds) {
			expect(createTimeDurationFromUnit(n, 1)).toEqual(fromNanosecondsBigInt(BigInt(n)));
		}
	});

	test("microseconds and unsafe integers", () => {
		const microsecondsList = [9007199254627199483904, -9007199254627199483904];
		for (const n of microsecondsList) {
			expect(createTimeDurationFromUnit(n, 1e3)).toEqual(fromNanosecondsBigInt(BigInt(n) * 1000n));
		}
	});
});

test("roundTimeDuration", () => {
	expect(
		roundTimeDuration(
			fromNanosecondsBigInt(BigInt(28 * nanosecondsPerHour)),
			8 * nanosecondsPerHour,
			roundingModeHalfEven,
		),
	).toEqual(fromNanosecondsBigInt(BigInt(32 * nanosecondsPerHour)));
});
