export function isObject(obj: unknown): obj is object {
	return !!obj && (typeof obj === "object" || typeof obj === "function");
}

export function createNullPrototypeObject<O = {}>(obj?: O): O {
	return Object.assign(Object.create(null), obj);
}
