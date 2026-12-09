/* Copy buttons and the contents highlight for the Agentic Development learning site. */

/**
 * Copies text to the clipboard. Uses the Clipboard API where the page is allowed to,
 * and falls back to a hidden text area with execCommand for older phone browsers.
 * Returns a promise that resolves once the text is copied.
 */
function copyText(text) {
  // Clipboard API: available on HTTPS pages such as GitHub Pages. If the browser refuses it,
  // fall back to the older way below.
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).catch(function () { return copyWithSelection(text); });
  }
  return copyWithSelection(text);
}

/**
 * Older copy method: puts the text in an off-screen text area, selects it and copies the
 * selection with execCommand. Returns a promise that resolves once the text is copied.
 */
function copyWithSelection(text) {
  return new Promise(function (resolve, reject) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    var ok = document.execCommand('copy');
    document.body.removeChild(area);
    if (ok) { resolve(); } else { reject(new Error('copy failed')); }
  });
}

/** How long the button says "Copied" before it goes back to "Copy", in milliseconds. */
var COPIED_LABEL_MS = 1600;

/**
 * Wires every .copy button: a click copies the text of the <pre> in the same box,
 * then the button reads "Copied" for a moment. A status line announces it to screen readers.
 */
function setUpCopyButtons() {
  var status = document.getElementById('copy-status');
  document.querySelectorAll('.copy').forEach(function (button) {
    button.addEventListener('click', function () {
      // Find the box this button belongs to, and the text inside it
      var box = button.closest('.codebox, .prompt');
      var pre = box ? box.querySelector('pre') : null;
      if (!pre) { return; }
      copyText(pre.textContent.replace(/\s+$/, '') + '\n').then(function () {
        button.textContent = 'Copied';
        button.classList.add('done');
        if (status) { status.textContent = 'Copied to the clipboard.'; }
        setTimeout(function () {
          button.textContent = 'Copy';
          button.classList.remove('done');
        }, COPIED_LABEL_MS);
      }).catch(function () {
        button.textContent = 'Select and copy';
      });
    });
  });
}

/**
 * Marks the contents link of the section being read, on wide screens where the contents
 * list stays beside the text. An IntersectionObserver reports which section crosses a line
 * a third of the way down the window.
 */
function setUpContentsHighlight() {
  if (!('IntersectionObserver' in window)) { return; }
  var links = {};
  document.querySelectorAll('.toc a').forEach(function (a) {
    links[a.getAttribute('href').slice(1)] = a;
  });
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) { return; }
      Object.keys(links).forEach(function (id) { links[id].classList.remove('active'); });
      var link = links[entry.target.id];
      if (link) { link.classList.add('active'); }
    });
  }, { rootMargin: '-33% 0px -66% 0px' });
  Object.keys(links).forEach(function (id) {
    var section = document.getElementById(id);
    if (section) { observer.observe(section); }
  });
}

setUpCopyButtons();
setUpContentsHighlight();
