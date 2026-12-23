import { toPng } from 'html-to-image';

const skipMarked = (node: Node) => !(node instanceof HTMLElement && node.dataset.noexport !== undefined);

/**
 * Renders a page section to a PNG file. Rendered twice because Safari often
 * leaves fonts and SVG out of the first pass.
 */
export async function renderToPng(node: HTMLElement, fileName: string): Promise<{ file: File; url: string }> {
  const pad = 18;
  const opts = {
    pixelRatio: 2,
    backgroundColor: getComputedStyle(document.body).backgroundColor,
    cacheBust: true,
    filter: skipMarked,
    // A paper margin around the cards so the picture doesn't crop at the edges.
    width: node.offsetWidth + pad * 2,
    height: node.offsetHeight + pad * 2,
    style: { padding: `${pad}px`, margin: '0', boxSizing: 'border-box' as const },
  };
  await toPng(node, opts);
  const url = await toPng(node, opts);
  const blob = await (await fetch(url)).blob();
  return { file: new File([blob], fileName, { type: 'image/png' }), url };
}

export function canShareFile(file: File): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
}

/**
 * Opens the share sheet (iPhone: Save Image, Messages, WhatsApp...) or falls back to a download.
 * Must run straight from a tap: Safari refuses to share once the tap is "used up" by slow work,
 * which is why the image is made first and shared on a second tap.
 */
export async function shareOrDownload(file: File, url: string, title: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (canShareFile(file)) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (err) {
      if ((err as Error).name === 'AbortError') return 'cancelled';
    }
  }
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return 'downloaded';
}
