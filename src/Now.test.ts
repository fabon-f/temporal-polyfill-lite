import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { OriginalDateTimeFormat } from "./DateTimeFormat.ts";
import { setSystemTimeZoneIdCacheTtl, systemTimeZoneIdentifier } from "./Now.ts";

function modifyTimeZone(timeZoneId: string) {
	const envKey = "TZ";
	const originalTimeZoneEnv = process.env[envKey];
	process.env[envKey] = timeZoneId;
	return {
		[Symbol.dispose]() {
			if (originalTimeZoneEnv !== undefined) {
				process.env[envKey] = originalTimeZoneEnv;
			} else {
				delete process.env[envKey];
			}
		},
	};
}

test("systemTimeZoneIdentifier and undefined time zone", () => {
	const originalResolvedOptions = OriginalDateTimeFormat.prototype.resolvedOptions;
	using _ = vi
		.spyOn(OriginalDateTimeFormat.prototype, "resolvedOptions")
		.mockImplementation(function (this: Intl.DateTimeFormat) {
			return {
				...originalResolvedOptions.apply(this),
				timeZone: undefined as unknown as string,
			};
		});
	expect(systemTimeZoneIdentifier()).toEqual("UTC");
});

describe("setSystemTimeZoneIdCacheTtl", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(0);
	});
	afterEach(() => {
		setSystemTimeZoneIdCacheTtl(0);
		vi.useRealTimers();
	});

	test("cache is disabled by default", () => {
		using stack = new DisposableStack();
		stack.use(modifyTimeZone("Europe/London"));
		expect(systemTimeZoneIdentifier()).toEqual("Europe/London");
		stack.use(modifyTimeZone("Asia/Tokyo"));
		expect(systemTimeZoneIdentifier()).toEqual("Asia/Tokyo");
	});

	test("clear cache", () => {
		using stack = new DisposableStack();
		stack.use(modifyTimeZone("Europe/London"));
		setSystemTimeZoneIdCacheTtl(1000);
		expect(systemTimeZoneIdentifier()).toEqual("Europe/London");
		stack.use(modifyTimeZone("Asia/Tokyo"));
		setSystemTimeZoneIdCacheTtl(0);
		setSystemTimeZoneIdCacheTtl(1000);
		expect(systemTimeZoneIdentifier()).toEqual("Asia/Tokyo");
	});

	test("disable cache", () => {
		using stack = new DisposableStack();
		stack.use(modifyTimeZone("Europe/London"));
		setSystemTimeZoneIdCacheTtl(1000);
		expect(systemTimeZoneIdentifier()).toEqual("Europe/London");
		stack.use(modifyTimeZone("Asia/Tokyo"));
		setSystemTimeZoneIdCacheTtl(0);
		expect(systemTimeZoneIdentifier()).toEqual("Asia/Tokyo");
	});

	test("cache expiration", () => {
		using stack = new DisposableStack();
		stack.use(modifyTimeZone("Europe/London"));
		setSystemTimeZoneIdCacheTtl(1000);
		expect(systemTimeZoneIdentifier()).toEqual("Europe/London");
		stack.use(modifyTimeZone("Asia/Tokyo"));
		expect(systemTimeZoneIdentifier()).toEqual("Europe/London");
		vi.advanceTimersByTime(1001);
		expect(systemTimeZoneIdentifier()).toEqual("Asia/Tokyo");
	});

	test("cache without expiration", () => {
		using stack = new DisposableStack();
		stack.use(modifyTimeZone("Europe/London"));
		setSystemTimeZoneIdCacheTtl(Infinity);
		expect(systemTimeZoneIdentifier()).toEqual("Europe/London");
		stack.use(modifyTimeZone("Asia/Tokyo"));
		vi.advanceTimersByTime(8.64e15);
		expect(systemTimeZoneIdentifier()).toEqual("Europe/London");
		setSystemTimeZoneIdCacheTtl(0);
		expect(systemTimeZoneIdentifier()).toEqual("Asia/Tokyo");
	});
});
