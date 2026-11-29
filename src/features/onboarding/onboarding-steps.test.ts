import { describe, expect, it } from "vitest";
import { getCompletedSteps, onboardingSteps } from "./onboarding-steps";

describe("onboarding guide", () => {
  it("offers a clear first-run sequence", () => {
    expect(onboardingSteps.map((step) => step.id)).toEqual(["projects", "topology", "simulate", "scenarios", "network", "costs", "drift", "terraform", "reports"]);
  });
  it("returns only known completed steps", () => {
    expect(getCompletedSteps(["simulate", "unknown", "terraform"]).map((step) => step.id)).toEqual(["projects", "simulate", "terraform"]);
  });
});
