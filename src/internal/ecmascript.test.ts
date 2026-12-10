import { describe, expect, test, vi } from "vitest";
import { toPrimitive } from "./ecmascript.ts";

describe("toPrimitive", () => {
	test("when Symbol.toPrimitive property is nullish", () => {
		expect(toPrimitive({ [Symbol.toPrimitive]: null })).toEqual("[object Object]");
		expect(toPrimitive({ [Symbol.toPrimitive]: undefined })).toEqual("[object Object]");
	});

	test("when Symbol.toPrimitive property is not a function", () => {
		expect(() => {
			toPrimitive({ [Symbol.toPrimitive]: 0 });
		}).toThrow(TypeError);
		expect(() => {
			toPrimitive({ [Symbol.toPrimitive]: {} });
		}).toThrow(TypeError);
	});

	test("Symbol.toPrimitive calls", () => {
		const fn = vi.fn<() => any>().mockReturnValue(0);
		const obj = { [Symbol.toPrimitive]: fn };
		const result = toPrimitive(obj);
		expect(result).toEqual(0);
		expect(fn).toHaveBeenCalledExactlyOnceWith("string");
		expect(fn.mock.contexts[0]).toBe(obj);
	});

	test("When Symbol.toPrimitive function does not return primitive", () => {
		expect(() => {
			toPrimitive({ [Symbol.toPrimitive]: () => [] });
		}).toThrow(TypeError);
		expect(() => {
			toPrimitive({ [Symbol.toPrimitive]: () => ({}) });
		}).toThrow(TypeError);
		expect(() => {
			toPrimitive({ [Symbol.toPrimitive]: () => vi.fn<any>() });
		}).toThrow(TypeError);
	});
});
