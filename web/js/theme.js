// 日夜模式:默认跟随系统,在设置里可以固定成浅色或深色。
// 首屏的 data-theme 由 index.html 的内联脚本先设好(避免闪一下),这里负责之后的变化。

const KEY = 'theme';
const system = matchMedia('(prefers-color-scheme: dark)');
const systemTheme = () => (system.matches ? 'dark' : 'light');
const saved = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};

function apply(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#000000' : '#f2f2f7';
}

// 'system' | 'light' | 'dark'
export const getTheme = () => saved() ?? 'system';

export function setTheme(choice) {
  try {
    if (choice === 'system') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch { /* 无痕模式等:只在本次打开生效 */ }
  apply(choice === 'system' ? systemTheme() : choice);
}

apply(saved() ?? systemTheme());
system.addEventListener('change', () => { if (!saved()) apply(systemTheme()); });
