try {
  const saved = localStorage.getItem('syntrofic-appearance')
  if (['system', 'light', 'dark'].includes(saved)) document.documentElement.dataset.syTheme = saved
} catch {}
