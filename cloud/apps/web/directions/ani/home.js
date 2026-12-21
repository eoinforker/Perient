;(function () {
  'use strict'

  const roots = Array.from(document.querySelectorAll('[data-steps]'))

  roots.forEach((root) => {
    const steps = Array.from(root.querySelectorAll('[data-step]'))
    if (!steps.length) return

    const activate = (step, focus) => {
      steps.forEach((item) => {
        const on = item === step
        item.classList.toggle('is-active', on)
        const head = item.querySelector('.an-step-head')
        if (head) head.setAttribute('aria-expanded', String(on))
      })
      if (focus) {
        const head = step.querySelector('.an-step-head')
        if (head) head.focus()
      }
    }

    steps.forEach((step, index) => {
      const head = step.querySelector('.an-step-head')
      if (!head) return
      head.addEventListener('click', () => {
        if (!step.classList.contains('is-active')) activate(step, false)
      })
      head.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
        event.preventDefault()
        const dir = event.key === 'ArrowRight' ? 1 : -1
        const next = steps[(index + dir + steps.length) % steps.length]
        activate(next, true)
      })
    })
  })
})()
