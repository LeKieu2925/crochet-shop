import { colorsTuple, createTheme } from "@mantine/core";

export const mantineTheme = createTheme({
  colors: {
    yarnBlue: colorsTuple([
      "#eef8e9",
      "#e0f0d7",
      "#cbe6bd",
      "#acd59c",
      "#87bf76",
      "#64a855",
      "#468a40",
      "#306b35",
      "#24562e",
      "#194323",
    ]),
  },
  primaryColor: "yarnBlue",
  primaryShade: 7,
  fontFamily: "var(--font-family-base)",
  fontSizes: { sm: "var(--text-meta)", md: "var(--text-body)", lg: "var(--text-lead)" },
  headings: {
    fontFamily: "var(--font-family-base)",
    fontWeight: "600",
  },
  defaultRadius: "sm",
});
