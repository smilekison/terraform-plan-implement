import { describe, expect, it } from "vitest";
import { getCompletedSteps, onboardingSteps } from "./onboarding-steps";

describe("onboarding guide", () => {
  it("offers a clear first-run sequence", () => {
    expect(onboardingSteps.map((step) => step.id)).toEqual(["topology", "simulate", "network", "terraform"]);
  });
  it("returns only known completed steps", () => {
    expect(getCompletedSteps(["simulate", "unknown", "terraform"]).map((step) => step.id)).toEqual(["simulate", "terraform"]);
  });
});
