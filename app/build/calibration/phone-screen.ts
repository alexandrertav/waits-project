// Project the visible phone controls onto its small 3D display. The larger HTML
// phone remains the interactive, accessible surface, including the sender iframe.
export function paintPhone(ctx: CanvasRenderingContext2D, element: Element) {
  const frame = element.querySelector('iframe');
  const document = frame?.contentDocument || element.ownerDocument;
  const root = frame ? document.body : element.querySelector('.cal-os');
  if (!root) return;
  const bounds = frame ? { left: 0, top: 0, width: frame.clientWidth, height: frame.clientHeight } : root.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const view = document.defaultView;
  if (!view) return;
  ctx.save();
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.scale(ctx.canvas.width / bounds.width, ctx.canvas.height / bounds.height);
  ctx.translate(-bounds.left, -bounds.top);
  const paint = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE && node.parentElement) {
      const content = node.textContent?.trim();
      if (!content) return;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = range.getBoundingClientRect();
      const type = view.getComputedStyle(node.parentElement);
      ctx.fillStyle = type.color;
      ctx.font = type.fontWeight + ' ' + type.fontSize + ' ' + type.fontFamily;
      ctx.fillText(content, rect.left, rect.top + parseFloat(type.fontSize), Math.max(rect.width, 1));
      return;
    }
    if (!(node instanceof view.Element) || node.matches('script, style, .sr-only, [hidden]')) return;
    const rect = node.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1 || rect.bottom < bounds.top || rect.top > bounds.top + bounds.height) return;
    const style = view.getComputedStyle(node);
    if (style.backgroundColor !== 'rgba(0, 0, 0, 0)') {
      ctx.fillStyle = style.backgroundColor;
      ctx.beginPath();
      ctx.roundRect(rect.left, rect.top, rect.width, rect.height, Math.min(parseFloat(style.borderRadius) || 0, rect.height / 2));
      ctx.fill();
    }
    if (node.tagName.toLowerCase() === 'svg') {
      if (rect.width > 100) {
        ctx.strokeStyle = '#418a84';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(rect.left + rect.width / 2, rect.top + rect.height / 2, rect.width / 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    }
    node.childNodes.forEach(paint);
  }
  paint(root);
  ctx.restore();
}
