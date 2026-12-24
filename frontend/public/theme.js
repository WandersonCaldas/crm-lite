// Aplica o tema antes da primeira pintura para evitar o clarão branco.
;(function () {
  var saved = null
  try {
    saved = localStorage.getItem('crmlite.theme')
  } catch {
    /* armazenamento bloqueado: usa o tema do sistema */
  }
  var dark = saved === 'dark' || (saved !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
})()
