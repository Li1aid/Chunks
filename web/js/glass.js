// 玻璃边缘折射:背后的内容在边缘被"掰弯",像一块有厚度的玻璃。
// 靠 backdrop-filter: url(#lens) 实现,只有 Chromium 支持;其他浏览器保持 CSS 里的普通玻璃。

const SCALE = 44;  // 边缘最大位移(px)的两倍
const BEZEL = 9;   // 折射只发生在这圈边缘里
const SVG_NS = 'http://www.w3.org/2000/svg';

// 位移贴图:R 管横向、B 管纵向,中间盖一块中性灰 = 不位移
function mapURL(w, h, r) {
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="${SVG_NS}" width="${w}" height="${h}">
    <linearGradient id="x" x1="1" x2="0"><stop stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient>
    <linearGradient id="y" x2="0" y2="1"><stop stop-color="#00f"/><stop offset="1" stop-color="#000"/></linearGradient>
    <rect width="${w}" height="${h}" fill="#000"/>
    <rect width="${w}" height="${h}" rx="${r}" fill="url(#x)"/>
    <rect width="${w}" height="${h}" rx="${r}" fill="url(#y)" style="mix-blend-mode:difference"/>
    <rect x="${BEZEL}" y="${BEZEL}" width="${w - BEZEL * 2}" height="${h - BEZEL * 2}" rx="${r - BEZEL}" fill="#808080" style="filter:blur(${BEZEL * 0.7}px)"/>
  </svg>`);
}

export function mountLens(el) {
  if (!navigator.userAgentData?.brands?.some((b) => b.brand === 'Chromium')) return;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0';
  svg.innerHTML = `<filter id="lens" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feImage x="0" y="0" preserveAspectRatio="none" result="map"/>
    <feDisplacementMap in="SourceGraphic" in2="map" scale="${SCALE}" xChannelSelector="R" yChannelSelector="B"/>
  </filter>`;
  document.body.append(svg);
  const image = svg.querySelector('feImage');

  new ResizeObserver(() => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (!w || !h) return;
    image.setAttribute('width', w);
    image.setAttribute('height', h);
    image.setAttribute('href', mapURL(w, h, parseFloat(getComputedStyle(el).borderRadius) || 0));
    el.classList.add('lens');
  }).observe(el);
}
