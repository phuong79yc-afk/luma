'use strict';
// Compatibility with existing invites and the Discord server authorization callback.
// Keep the one-time return value in the fragment, never in query strings.
(() => {
  const dest = new URL('./dashboard-v2.html',location.href)
  const params = new URLSearchParams(location.search)
  const lang = params.get('lang')
  if (lang === 'en' || lang === 'vi') dest.searchParams.set('lang',lang)
  const returning = /^#(?:finish=[\w-]{43}|cancel)$/.test(location.hash)
  if (!returning && params.get('demo') === '1') dest.searchParams.set('demo','1')
  dest.hash = returning ? location.hash : '#servers'
  location.replace(dest.href)
})()

