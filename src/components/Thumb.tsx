import { OptimizedImage } from "@/components/OptimizedImage";

/**
 * Small cover for tables and lists. Uploaded photos live in Postgres at full
 * size (up to 12 MB), so a raw <img> in a list downloads every original.
 * This asks the image optimizer for a thumbnail and loads it lazily.
 */
export function Thumb({ src, alt = "", width, height, className = "" }: { src: string; alt?: string; width: number; height: number; className?: string }) {
  return <OptimizedImage src={src} alt={alt} width={width} height={height} loading="lazy" className={`object-cover ${className}`} />;
}
