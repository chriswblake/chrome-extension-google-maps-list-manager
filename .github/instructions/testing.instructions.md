---
description: Instructions for making unit tests for Typescript/JavaScript code
applyTo: "**/*.ts, **/*.js"
---

Tests are ideally independent.
Do not use mocking.

Do not use loops. If there are multiple situations to check for a test, use the variable name to describe each.
Too many situations in a single test means the test is doing too much. Break it up into multiple tests.

Tests must have 4 clearly labeled areas: Description, Arrange, Act, Assert.

A test failure in the "Arrange" means the setup isn't correct.
A test failure in "Act" means the code did not run correct.
A test failure in the "Assert" means things ran, but the results were not as expected.

All inputs in ACT must be declared in ARRANGE.
In ASSERT, if there are multiple things to verify, group them in logical sections.

Example:

```typescript
import { describe, expect, it } from "vitest";

/** Adds two integers together. */
function add(a: number, b: number): number {
	return a + b;
}

describe("add", () => {
	it("verifies positive integers for inputs", () => {
		// Description: Submits positive integers for both inputs to verify
    // typing and correct result

		// Arrange
		const inputA = 5;
		const inputB = 7;
		const expected = 12;

		// Act
		const actual = add(inputA, inputB);

		// Assert - No errors
    ...

		// Assert - Correct structure
    ...

		// Assert - Correct result
		expect(actual).toBe(expected);
	});
});
```
