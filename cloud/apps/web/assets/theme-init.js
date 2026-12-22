!function () {
  try {
    var t = localStorage.getItem('ceruden-site-theme')
    var r = t === 'daylight' || t === 'obsidian' ? t : matchMedia('(prefers-color-scheme: dark)').matches ? 'obsidian' : 'daylight'
    document.documentElement.dataset.theme = r
  } catch (e) {}
}()
