;(function () {
  'use strict'

  const toast = document.createElement('div')
  toast.className = 'bk-toast'
  toast.setAttribute('role', 'status')
  toast.setAttribute('aria-live', 'polite')
  document.body.appendChild(toast)

  let timer = 0
  const show = (message) => {
    toast.textContent = message
    toast.classList.add('is-on')
    clearTimeout(timer)
    timer = setTimeout(() => toast.classList.remove('is-on'), 1800)
  }

  document.querySelectorAll('.bk-swatch').forEach((swatch) => {
    swatch.addEventListener('click', () => {
      const hex = swatch.dataset.hex || ''
      if (!hex) return
      show(hex + ' copied')
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(hex).catch(() => {})
      }
    })
  })
})()
