import { expect, test } from "vitest";
import { isObject } from "./object.ts";

test("isObject", () => {
	expect(isObject({})).toBe(true);
	expect(isObject([])).toBe(true);
	expect(isObject(() => {})).toBe(true);

	expect(isObject(undefined)).toBe(false);
	expect(isObject(null)).toBe(false);
	expect(isObject(true)).toBe(false);
	expect(isObject(1)).toBe(false);
	expect(isObject(1n)).toBe(false);
	expect(isObject("foo")).toBe(false);
	expect(isObject(Symbol())).toBe(false);
});
