import { cx } from "@/lib/cx";
import "./velocity-marquee.scss";

interface VelocityMarqueeProps {
  phrases: readonly string[];
  /** Pixels a second when the page is still. */
  speed?: number;
}

// A band of the house's words that drifts sideways, and runs faster and leans with the speed
// of the scroll (SiteMotion, after React Bits' ScrollVelocity). It repeats words said
// elsewhere on the page, so it's hidden from assistive technology. Without motion it's a
// still line of type.
export function VelocityMarquee({ phrases, speed = 40 }: VelocityMarqueeProps) {
  // Each half of the track is the phrases twice over: wider than the widest screen, so the
  // wrap at half its width never shows a gap.
  const half = [...phrases, ...phrases];

  return (
    <div className="velocity-marquee" data-marquee={speed} aria-hidden="true">
      <div className="velocity-marquee__track" data-marquee-track>
        {[0, 1].map((copy) =>
          half.map((phrase, index) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list, repeated on purpose
              key={`${copy}-${index}`}
              className={cx(
                "velocity-marquee__phrase",
                index % 2 === 1 && "velocity-marquee__phrase--outline",
              )}
            >
              {phrase}
              <span className="velocity-marquee__mark" />
            </span>
          )),
        )}
      </div>
    </div>
  );
}
