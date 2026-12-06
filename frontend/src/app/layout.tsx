import type { Metadata } from "next";
import "bootstrap/dist/css/bootstrap.min.css";
import "./globals.css";
import { DataProvider } from "@/context/DataContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export const metadata: Metadata = {
  title: "ValoVault - Valorant Inventory Manager",
  description: "Manage your Valorant skins and presets",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-bs-theme="dark">
      <body>
        <ErrorBoundary>
          <DataProvider>{children}</DataProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
