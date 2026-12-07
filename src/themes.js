// Add themes here using the same five colors. UI shades are derived in themes.css.
export const themes = {
  synthwave: {
    background: '#111111',
    surface: '#000000',
    text: '#f0fff5',
    accent: 'rgb(0, 0, 0)',
    // accent: 'rgb(66, 245, 182)',
    highlight: 'rgb(60, 200, 180)',
    // highlight: '#fb928b',
  },
};

export function setupThemes() {
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');

  const applyTheme = () => {
    const theme = Object.hasOwn(themes, root.dataset.theme)
      ? themes[root.dataset.theme]
      : themes.synthwave;

    for (const [name, color] of Object.entries(theme)) {
      root.style.setProperty(`--theme-${name}`, color);
    }
    if (themeColor) themeColor.content = theme.background;
  };

  applyTheme();
  new MutationObserver(applyTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
}