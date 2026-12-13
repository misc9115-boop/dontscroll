import { describe, expect, it } from "vitest";
import { timeRange } from "./format";

describe("timeRange", () => {
  it("formats ranges compactly", () => {
    expect(timeRange({ minMinutes: 5, maxMinutes: 5 })).toBe("5 min");
    expect(timeRange({ minMinutes: 20, maxMinutes: 30 })).toBe("20–30 min");
    expect(timeRange({ minMinutes: 30, maxMinutes: 60 })).toBe("30 min–1 hr");
    expect(timeRange({ minMinutes: 60, maxMinutes: 180 })).toBe("1–3 hr");
    expect(timeRange({ minMinutes: 90, maxMinutes: 90 })).toBe("1.5 hr");
  });
});
