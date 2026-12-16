export const colors = {
  background: "#090812",
  surface: "#14111F",
  surfaceRaised: "#1C1729",
  surfaceSoft: "#211B31",
  border: "#2B2440",
  text: "#F7F4FC",
  textMuted: "#A59BB8",
  textSubtle: "#766D88",
  primary: "#9A65F5",
  primaryStrong: "#7C3AED",
  primarySoft: "#2A1D43",
  success: "#55D6A0",
  warning: "#F2B866",
  danger: "#F16D79",
  white: "#FFFFFF",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  section: 30,
} as const;

export const radius = {
  sm: 12,
  md: 18,
  lg: 24,
  pill: 999,
} as const;

export const activityTypes = [
  { id: "walking", label: "Walking", icon: "walk" },
  { id: "running", label: "Running", icon: "speedometer" },
  { id: "cycling", label: "Cycling", icon: "bicycle" },
  { id: "hiking", label: "Hiking", icon: "trail-sign" },
  { id: "gym", label: "Gym", icon: "barbell" },
  { id: "yoga", label: "Yoga", icon: "body" },
  { id: "swimming", label: "Swimming", icon: "water" },
  { id: "other", label: "Other", icon: "ellipsis-horizontal" },
] as const;

export type ActivityTypeId = (typeof activityTypes)[number]["id"];
