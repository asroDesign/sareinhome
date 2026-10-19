import Image, { type ImageProps } from "next/image";

/** Local uploads and the approved image CDN use responsive WebP optimization.
 * Other existing CMS sources retain compatibility without widening the optimizer allowlist. */
export function OptimizedImage(props: ImageProps) {
  const src = typeof props.src === "string" ? props.src : "";
  const canOptimize = (src.startsWith("/") && !src.startsWith("//")) || src.startsWith("https://images.unsplash.com/");
  return <Image {...props} alt={props.alt} unoptimized={!canOptimize} />;
}
