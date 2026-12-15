import { Button } from "@nuvui/react";
import Image from "next/image";
import Link from "next/link";
import { CtaLabel } from "@/components/cta/cta-label";
import { ProductCard } from "@/components/product-card/product-card";
import type { Product, ProductImage } from "@/lib/catalog/types";
import { cx } from "@/lib/cx";
import { href, type Path } from "@/lib/routes";
import "./editorial.scss";

interface EditorialProps {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  image: ProductImage;
  cta: { label: string; href: Path };
  products: readonly Product[];
  reverse?: boolean;
}

// A large photograph beside a short story and the pieces it shows.
export function Editorial({
  id,
  eyebrow,
  title,
  body,
  image,
  cta,
  products,
  reverse = false,
}: EditorialProps) {
  return (
    <section className={cx("editorial", reverse && "editorial--reverse")} aria-labelledby={id}>
      <div className="editorial__figure" data-reveal="image">
        {/* Drifts against the scroll inside the frame, on wide screens. */}
        <div className="editorial__layer" data-parallax="0.14">
          <Image
            className="editorial__image"
            src={image.src}
            alt={image.alt}
            fill
            sizes="(min-width: 64rem) 50vw, 100vw"
          />
        </div>
      </div>
      <div className="editorial__content">
        <p className="editorial__eyebrow" data-reveal="up">
          {eyebrow}
        </p>
        <h2 id={id} className="editorial__title" data-reveal="lines">
          {title}
        </h2>
        <p className="editorial__body" data-reveal="up">
          {body}
        </p>
        <Button
          asChild
          intent="secondary"
          className="cta cta--quiet editorial__cta"
          data-reveal="up"
        >
          <Link href={href(cta.href)}>
            <CtaLabel>{cta.label}</CtaLabel>
          </Link>
        </Button>
        <ul className="editorial__products" aria-label={`Pieces from ${title}`}>
          {products.map((product) => (
            <li key={product.handle}>
              <ProductCard product={product} sizes="(min-width: 64rem) 20vw, 45vw" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
