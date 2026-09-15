import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto w-full max-w-5xl px-6 py-8 text-sm text-muted-foreground">
        <p>
          {siteConfig.name} · {siteConfig.city.name}, {siteConfig.city.country}
        </p>
      </div>
    </footer>
  );
}
