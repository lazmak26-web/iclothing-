import type { ComponentProps, ReactElement } from "react";

interface NeonLogoProps extends ComponentProps<"div"> {
  src?: string;
  text?: string;
  fontFamily?: string;
  fontWeight?: number;
  scale?: number;
  baseColor?: string;
  colors?: readonly string[];
  heat?: number;
  radius?: number;
  softness?: number;
  swell?: number;
  idle?: "drift" | "lit" | "none";
  speed?: number;
  igniteOnClick?: boolean;
  interactive?: boolean;
  intro?: boolean;
  opacity?: number;
  dpr?: number;
}

export default function NeonLogo(props: NeonLogoProps): ReactElement;
