const artwork = {
  logo: {
    light: ['logo-light.svg', 353, 116],
    dark: ['logo-dark.svg', 284, 94],
  },
  icon: {
    light: ['icon-black.svg', 111, 116],
    dark: ['icon-white.svg', 89, 94],
  },
}

export function brandImageProps(kind, theme) {
  const [file, width, height] = artwork[kind][theme === 'light' ? 'light' : 'dark']
  return { src: import.meta.env.BASE_URL + 'branding/' + file + '?v=abstract-summit-clear', width, height }
}

export function brandImage(kind, alt = '') {
  const { src, width, height } = brandImageProps(kind, document.documentElement.dataset.theme)
  return `<img class="peak-brand" data-peak-brand="${kind}" src="${src}" width="${width}" height="${height}" alt="${alt}">`
}

export function hydrateBranding(scope = document) {
  for (const placeholder of scope.querySelectorAll('[data-peak-brand]:not(img)')) {
    placeholder.outerHTML = brandImage(placeholder.dataset.peakBrand, placeholder.dataset.brandLabel)
  }
}

export function updateBranding(theme) {
  for (const image of document.querySelectorAll('img[data-peak-brand]')) {
    Object.assign(image, brandImageProps(image.dataset.peakBrand, theme))
  }

  const favicon = document.getElementById('peak-favicon')
  if (!favicon) return
  const next = theme === 'light' ? favicon.dataset.light : favicon.dataset.dark
  if (favicon.getAttribute('href') === next) return

  const replacement = favicon.cloneNode()
  replacement.setAttribute('href', next)
  favicon.replaceWith(replacement)
}
