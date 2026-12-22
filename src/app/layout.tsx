import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "MediBridge AI | Personal health workspace",
    template: "%s · MediBridge AI",
  },
  description:
    "Explore a fictional care journey with records, appointments and medication schedules in one place.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
