function playLink(href, label) {
  const a = document.createElement('a');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  a.textContent = label;
  return a;
}

function showPlay() {
  const b = L.play;
  if (!b || !/Android/i.test(navigator.userAgent) || fetchStored(KEY + '.play')) return;
  const box = document.createElement('div');
  box.id = 'beta';
  const text = document.createElement('p');
  text.textContent = b.text;
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label', b.close);
  close.addEventListener('click', () => {
    store(KEY + '.play', '1');
    box.remove();
  });
  box.append(text, close, playLink(b.url, b.get));
  $('app').prepend(box);
}
