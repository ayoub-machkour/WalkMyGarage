/** CSS that the exported SVG needs, since page stylesheets do not travel with it. */
const EXPORT_CSS = `
  text { font-family: 'Segoe UI', system-ui, sans-serif; }
  .room-name { font-size: 12px; font-weight: 600; fill: #2e2a26; }
  .room-area { font-size: 11px; fill: #8a8178; }
  .dim-label { font-size: 11px; fill: #3d6b80; }
  .dimensions text { stroke: #fbfaf7; stroke-width: 4px; paint-order: stroke; }
  .draft-label { display: none; }
`;

/** Rasterise an on-screen SVG to a PNG data URL at the given pixel ratio. */
export function svgToPng(svg: SVGSVGElement, pixelRatio = 2): Promise<string> {
  const { width, height } = svg.getBoundingClientRect();
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  style.textContent = EXPORT_CSS;
  clone.insertBefore(style, clone.firstChild);
  const data = new XMLSerializer().serializeToString(clone);
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(data)}`;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width * pixelRatio;
      canvas.height = height * pixelRatio;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas not available'));
      ctx.scale(pixelRatio, pixelRatio);
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Could not render the plan image'));
    img.src = url;
  });
}
