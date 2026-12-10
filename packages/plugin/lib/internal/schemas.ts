import { z } from "zod"

/**
 * Schema that only checks that the value is a function. Its signature is up to TypeScript:
 * zod cannot check what a function takes and returns.
 *
 * @typeParam T - Function type the value is typed as.
 * @returns Schema of a function typed as `T`.
 */
export function functionSchema<T extends (...args: never[]) => unknown>() {
  return z.custom<T>(value => typeof value === "function", { error: "Expected a function" })
}

/**
 * Schema that only checks that the value is an object with the given methods, such as an
 * implementation of a contract. What the methods take and return is up to TypeScript.
 *
 * @typeParam T - Contract the value is typed as.
 * @param methods - Methods the value must have.
 * @returns Schema of an object typed as `T`.
 */
export function implementationSchema<T extends object>(...methods: (keyof T & string)[]) {
  return z.custom<T>(
    value =>
      typeof value === "object" &&
      value !== null &&
      methods.every(method => typeof Reflect.get(value, method) === "function"),
    { error: `Expected an object with ${methods.map(method => `${method}()`).join(", ")}` }
  )
}
