(function () {
  'use strict';

  var buttons = Array.prototype.slice.call(document.querySelectorAll('.gallery-list .art-button[data-full]'));
  var lightbox = document.getElementById('lightbox');
  if (!buttons.length || !lightbox) return;

  var stage = document.getElementById('lightboxStage');
  var image = document.getElementById('lightboxImage');
  var title = document.getElementById('lightboxTitle');
  var count = document.getElementById('lightboxCount');
  var openFile = document.getElementById('lightboxOpenFile');
  var closeButton = document.getElementById('lightboxClose');
  var previousButton = document.getElementById('lightboxPrevious');
  var nextButton = document.getElementById('lightboxNext');
  var zoomInButton = document.getElementById('zoomIn');
  var zoomOutButton = document.getElementById('zoomOut');
  var zoomResetButton = document.getElementById('zoomReset');
  var zoomReadout = document.getElementById('zoomReadout');

  var current = 0;
  var scale = 1;
  var x = 0;
  var y = 0;
  var dragging = false;
  var dragStartX = 0;
  var dragStartY = 0;
  var lastFocus = null;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function applyTransform() {
    var maxX = Math.max(0, (image.offsetWidth * scale - stage.clientWidth) / 2);
    var maxY = Math.max(0, (image.offsetHeight * scale - stage.clientHeight) / 2);
    x = clamp(x, -maxX, maxX);
    y = clamp(y, -maxY, maxY);
    image.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0) scale(' + scale + ')';
    zoomReadout.textContent = Math.round(scale * 100) + '%';
  }

  function resetTransform() {
    scale = 1;
    x = 0;
    y = 0;
    applyTransform();
  }

  function load(index) {
    current = (index + buttons.length) % buttons.length;
    var button = buttons[current];
    var preview = button.querySelector('img');
    image.src = button.dataset.full;
    image.alt = preview ? preview.alt : '';
    title.textContent = button.dataset.title;
    count.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(buttons.length).padStart(2, '0');
    openFile.href = button.dataset.full;
    resetTransform();
  }

  function open(index) {
    lastFocus = document.activeElement;
    load(index);
    lightbox.hidden = false;
    document.body.classList.add('lightbox-open');
    closeButton.focus();
  }

  function close() {
    lightbox.hidden = true;
    document.body.classList.remove('lightbox-open');
    image.removeAttribute('src');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function zoomBy(amount) {
    scale = clamp(scale + amount, 1, 5);
    if (scale === 1) {
      x = 0;
      y = 0;
    }
    applyTransform();
  }

  buttons.forEach(function (button, index) {
    button.addEventListener('click', function () {
      open(index);
    });
  });

  document.querySelectorAll('[data-open-piece]').forEach(function (button) {
    button.addEventListener('click', function () {
      open(Number(button.dataset.openPiece) || 0);
    });
  });

  closeButton.addEventListener('click', close);
  previousButton.addEventListener('click', function () { load(current - 1); });
  nextButton.addEventListener('click', function () { load(current + 1); });
  zoomInButton.addEventListener('click', function () { zoomBy(0.5); });
  zoomOutButton.addEventListener('click', function () { zoomBy(-0.5); });
  zoomResetButton.addEventListener('click', resetTransform);

  stage.addEventListener('wheel', function (event) {
    event.preventDefault();
    zoomBy(event.deltaY < 0 ? 0.25 : -0.25);
  }, { passive: false });

  stage.addEventListener('pointerdown', function (event) {
    if (event.button !== 0) return;
    dragging = true;
    dragStartX = event.clientX - x;
    dragStartY = event.clientY - y;
    stage.classList.add('dragging');
    stage.setPointerCapture(event.pointerId);
  });

  stage.addEventListener('pointermove', function (event) {
    if (!dragging) return;
    x = event.clientX - dragStartX;
    y = event.clientY - dragStartY;
    applyTransform();
  });

  function endDrag(event) {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('dragging');
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
  }

  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  stage.addEventListener('dblclick', function () {
    if (scale === 1) {
      scale = 2;
    } else {
      scale = 1;
      x = 0;
      y = 0;
    }
    applyTransform();
  });

  image.addEventListener('dragstart', function (event) {
    event.preventDefault();
  });

  document.addEventListener('keydown', function (event) {
    if (lightbox.hidden) return;
    if (event.key === 'Tab') {
      var focusable = Array.prototype.slice.call(lightbox.querySelectorAll('button, a[href]'));
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (!lightbox.contains(document.activeElement) || (event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      load(current - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      load(current + 1);
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomBy(0.5);
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      zoomBy(-0.5);
    } else if (event.key === '0') {
      event.preventDefault();
      resetTransform();
    }
  });

  function initMagnifiers() {
    var zoom = 2.25;
    var magnifiers = [];

    document.querySelectorAll('.art-button').forEach(function (button) {
      var imageElement = button.querySelector('img');
      if (!imageElement) return;

      var lens = document.createElement('span');
      lens.className = 'magnifier';
      lens.setAttribute('aria-hidden', 'true');
      button.appendChild(lens);
      magnifiers.push(lens);

      function show(event) {
        if (event.pointerType === 'touch') return;
        var imageRect = imageElement.getBoundingClientRect();
        var buttonRect = button.getBoundingClientRect();
        if (!imageRect.width || !imageRect.height) return;

        var pointerX = event.clientX - imageRect.left;
        var pointerY = event.clientY - imageRect.top;
        if (pointerX < 0 || pointerX > imageRect.width || pointerY < 0 || pointerY > imageRect.height) {
          hide();
          return;
        }

        var radius = lens.offsetWidth / 2;
        var x = clamp(pointerX, radius, imageRect.width - radius);
        var y = clamp(pointerY, radius, imageRect.height - radius);
        var source = imageElement.currentSrc || imageElement.src;

        lens.style.left = (imageRect.left - buttonRect.left + x - radius) + 'px';
        lens.style.top = (imageRect.top - buttonRect.top + y - radius) + 'px';
        lens.style.backgroundImage = 'url("' + source.replace(/"/g, '%22') + '")';
        lens.style.backgroundSize = (imageRect.width * zoom) + 'px ' + (imageRect.height * zoom) + 'px';
        lens.style.backgroundPosition = (radius - x * zoom) + 'px ' + (radius - y * zoom) + 'px';
        lens.style.display = 'block';
      }

      function hide() {
        lens.style.display = 'none';
      }

      button.addEventListener('pointerenter', show);
      button.addEventListener('pointermove', show);
      button.addEventListener('pointerleave', hide);
      button.addEventListener('pointercancel', hide);
    });

    window.addEventListener('scroll', function () {
      magnifiers.forEach(function (lens) {
        lens.style.display = 'none';
      });
    }, { passive: true });
  }

  initMagnifiers();

  window.addEventListener('load', function () {
    if (!location.hash) return;
    var target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    document.documentElement.style.scrollBehavior = 'auto';
    target.scrollIntoView();
    document.documentElement.style.scrollBehavior = '';
  });
})();
