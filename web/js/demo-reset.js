// 演示重置:把示例卡片和翻译记录恢复成第一次打开的样子,方便下一位体验者。
// 只动演示数据(独立的 chunks-demo 库和演示专用的历史记录),不碰偏好设置。

import { clearCards, putCards } from './db.js';
import { demoCards } from './demo-data.js';
import { DEMO_HISTORY_KEY } from './translation-history.js';

export async function resetDemo() {
  await clearCards();
  await putCards(demoCards());
  try { localStorage.removeItem(DEMO_HISTORY_KEY); } catch { /* 存储不可用时只重置卡片 */ }
  location.reload();
}

// 电脑上 <body> 就是那部"手机",按钮要待在手机外的网页右上角,所以挂在 <html> 下面。
// 手机上没有"外面",样式里把它藏起来,改用设置页的 Reset Demo。
export function mountDemoReset() {
  const btn = document.createElement('button');
  btn.className = 'demo-reset';
  btn.title = 'Reset demo';
  btn.setAttribute('aria-label', 'Reset demo');
  btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  btn.addEventListener('click', resetDemo);
  document.documentElement.append(btn);
}
