(function () {
  'use strict';

  var player = document.getElementById('musicPlayer');
  var audio = document.getElementById('museumAudio');
  var toggle = document.getElementById('musicToggle');
  var mute = document.getElementById('musicMute');
  var seek = document.getElementById('musicSeek');
  var time = document.getElementById('musicTime');
  var duration = document.getElementById('musicDuration');

  if (!player || !audio || !toggle || !mute || !seek || !time || !duration) return;

  function formatTime(value) {
    if (!isFinite(value) || value < 0) return '--:--';
    var seconds = Math.floor(value);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  function setPlaying(playing) {
    player.classList.toggle('is-playing', playing);
    toggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
    toggle.setAttribute('aria-label', playing ? 'Pause museum audio' : 'Play museum audio');
    toggle.title = playing ? 'Pause' : 'Play';
  }

  function setMuted(muted) {
    player.classList.toggle('is-muted', muted);
    mute.setAttribute('aria-pressed', muted ? 'true' : 'false');
    mute.setAttribute('aria-label', muted ? 'Unmute museum audio' : 'Mute museum audio');
    mute.title = muted ? 'Unmute' : 'Mute';
  }

  toggle.addEventListener('click', function () {
    if (audio.paused) {
      audio.play().catch(function () {});
    } else {
      audio.pause();
    }
  });

  mute.addEventListener('click', function () {
    audio.muted = !audio.muted;
  });

  audio.addEventListener('play', function () { setPlaying(true); removeGestureListeners(); });
  audio.addEventListener('pause', function () { setPlaying(false); });
  audio.addEventListener('ended', function () { setPlaying(false); });

  audio.addEventListener('loadedmetadata', function () {
    if (isFinite(audio.duration)) {
      duration.textContent = formatTime(audio.duration);
      seek.max = audio.duration;
      seek.step = 0.1;
    }
  });

  audio.addEventListener('timeupdate', function () {
    time.textContent = formatTime(audio.currentTime);
    if (document.activeElement !== seek) {
      seek.value = audio.currentTime;
    }
  });

  seek.addEventListener('input', function () {
    if (!isFinite(audio.duration)) return;
    audio.currentTime = parseFloat(seek.value) || 0;
    time.textContent = formatTime(audio.currentTime);
  });

  var gestureEvents = ['pointerdown', 'keydown', 'touchstart'];
  var gestureHandler = null;

  function removeGestureListeners() {
    if (!gestureHandler) return;
    gestureEvents.forEach(function (eventName) {
      document.removeEventListener(eventName, gestureHandler, true);
    });
    gestureHandler = null;
  }

  function addGestureListeners() {
    if (gestureHandler) return;
    gestureHandler = function () { attemptAutoplay(); };
    gestureEvents.forEach(function (eventName) {
      document.addEventListener(eventName, gestureHandler, true);
    });
  }

  function attemptAutoplay() {
    if (!audio.paused) return;
    try {
      var result = audio.play();
      if (result && typeof result.catch === 'function') {
        result.catch(function () { addGestureListeners(); });
      }
    } catch (error) {
      addGestureListeners();
    }
  }

  audio.volume = 0.8;
  audio.muted = false;
  setPlaying(false);
  setMuted(false);
  attemptAutoplay();
})();
