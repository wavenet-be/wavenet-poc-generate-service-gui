const theme = {
  colors: {
    primary: "#D97706",
    secondary: "#1C1917",
    accent: "#92400E",
    background: "#FAFAF9",
    surface: "#FFFFFF",
    text: "#111827",
    muted: "#6B7280",
    error: "#DC2626",
    success: "#16A34A",
    warning: "#D97706",
  },
  fonts: {
    sans: "Inter, ui-sans-serif, system-ui, sans-serif",
    mono: "JetBrains Mono, ui-monospace, monospace",
  },
  radius: {
    sm: "0.25rem",
    md: "0.375rem",
    lg: "0.5rem",
  },
} as const;

export default theme;
