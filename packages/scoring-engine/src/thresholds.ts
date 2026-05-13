// All tunable scoring thresholds in one place.
// Adjust before a demo to calibrate human vs bot separation.
export const THRESHOLDS = {
  // Straight-line mouse: max angle variance to flag as robotic (radians)
  straightLineAngleVariance: 0.05,

  // Low timing variance: max stdev of inter-event intervals (ms) to flag
  lowTimingVarianceStdev: 8,

  // Instant click: max ms between last mousemove and click to flag as bot
  instantClickMs: 20,

  // Unrealistic cursor speed: px/ms above which movement is inhuman
  unrealisticSpeedPxPerMs: 5,

  // Minimum mousemove events needed before mouse analysis runs
  minMouseEvents: 5,

  // Minimum key events needed before keyboard analysis runs
  minKeyEvents: 4,

  // Minimum total events before any scoring is attempted
  minTotalEvents: 3,
} as const;
