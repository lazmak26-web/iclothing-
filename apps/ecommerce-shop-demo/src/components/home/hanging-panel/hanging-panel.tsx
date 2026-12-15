import Image from "next/image";
import Link from "next/link";
import { Price } from "@/components/price/price";
import type { RailProduct } from "@/lib/catalog";
import { href } from "@/lib/routes";
import "./hanging-panel.scss";

function Hanger({ clips }: { clips: boolean }) {
  return (
    <Image
      className="hanging-panel__hanger"
      src={clips ? "/panel/hanger-clips.webp" : "/panel/hanger.webp"}
      alt=""
      width={800}
      height={368}
      sizes="(min-width: 64rem) 12vw, 38vw"
      loading="eager"
    />
  );
}

function Tag({ product }: Pick<RailProduct, "product">) {
  return (
    <span className="hanging-panel__tag">
      <span className="hanging-panel__name">{product.title}</span>
      <Price price={product.price} compareAtPrice={product.compareAtPrice} size="sm" />
    </span>
  );
}

// The shop wall at the top of the home page, rendered by tools/render_panel.py: garments on a rail, sneakers on the shelf below.
export function HangingPanel({
  products: { hanging, shelf },
}: {
  products: { hanging: readonly RailProduct[]; shelf: readonly RailProduct[] };
}) {
  return (
    <section className="hanging-panel" aria-label="On the rail">
      <div className="hanging-panel__scroller">
        <div className="hanging-panel__wall">
          <ul className="hanging-panel__rail">
            {hanging.map(({ product, image }, index) => (
              <li key={product.handle}>
                <Link className="hanging-panel__item" href={href(`/products/${product.handle}`)}>
                  <span className="hanging-panel__sway">
                    <span className="hanging-panel__swing">
                      <Hanger clips={product.category === "pants"} />
                      <Image
                        className={`hanging-panel__garment hanging-panel__garment--${product.category}`}
                        src={image.src}
                        alt={product.images[0]?.alt ?? product.title}
                        width={image.width}
                        height={image.height}
                        sizes="(min-width: 64rem) 12vw, 38vw"
                        preload={index < 3}
                        loading={index < 3 ? "eager" : "lazy"}
                      />
                    </span>
                  </span>
                  <Tag product={product} />
                </Link>
              </li>
            ))}
          </ul>
          {shelf.length > 0 && (
            <ul className="hanging-panel__shelf">
              {shelf.map(({ product, image }) => (
                <li key={product.handle}>
                  <Link className="hanging-panel__item" href={href(`/products/${product.handle}`)}>
                    <span className="hanging-panel__stand">
                      <Image
                        className="hanging-panel__sneaker"
                        src={image.src}
                        alt={product.images[0]?.alt ?? product.title}
                        width={image.width}
                        height={image.height}
                        sizes="(min-width: 64rem) 14vw, 45vw"
                      />
                    </span>
                    <Tag product={product} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
