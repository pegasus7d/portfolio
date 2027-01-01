"use client";

import { PageError } from "@/components/ui/Safe";

/** The last resort, when even the menu or the layout broke. It replaces the whole page; the styles that were there stay. */
export default function GlobalError({ error }: { error: unknown }) {
  return (
    <html lang="en">
      <body className="bg-background font-sans text-foreground">
        <PageError error={error} />
      </body>
    </html>
  );
}
