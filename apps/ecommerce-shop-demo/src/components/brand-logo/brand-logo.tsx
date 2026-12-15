import { site } from "@/lib/site";
import "./brand-logo.scss";

// The store's name, brushed on like a Miami shop sign.
export function BrandLogo() {
  return <span className="brand-logo">{site.name}</span>;
}
