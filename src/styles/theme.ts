import { colorsTuple, createTheme } from "@mantine/core";

export const mantineTheme = createTheme({
  colors: {
    yarnBlue: colorsTuple([
      "#eff6ff",
      "#dbeafe",
      "#bfdbfe",
      "#93c5fd",
      "#60a5fa",
      "#3b82f6",
      "#2563eb",
      "#1d4ed8",
      "#1e40af",
      "#1e3a8a",
    ]),
  },
  primaryColor: "yarnBlue",
  fontFamily: "var(--font-family-base)",
  headings: {
    fontFamily: "var(--font-family-base)",
    fontWeight: "600",
  },
  defaultRadius: "md",
});
