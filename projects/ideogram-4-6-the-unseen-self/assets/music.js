(function () {
  'use strict';

  var player = document.getElementById('musicPlayer');
  var audio = document.getElementById('museumAudio');
  var toggle = document.getElementById('musicToggle');
  var next = document.getElementById('musicNext');
  var mute = document.getElementById('musicMute');
  var seek = document.getElementById('musicSeek');
  var time = document.getElementById('musicTime');
  var duration = document.getElementById('musicDuration');
  var titleText = document.getElementById('musicTitleText');
  var credit = document.getElementById('musicCredit');

  if (!player || !audio || !toggle || !next || !mute || !seek || !time || !duration || !titleText || !credit) return;

  var tracks = [
    { file: 'dies-irae.mp3', title: 'Dies irae', credit: 'Mozart, Requiem K. 626' },
    { file: 'danse-macabre.mp3', title: 'Danse macabre', credit: 'Saint-Saens, Op. 40' },
    { file: 'in-the-hall-of-the-mountain-king.mp3', title: 'In the Hall of the Mountain King', credit: 'Grieg, Peer Gynt' },
    { file: 'toccata-and-fugue.mp3', title: 'Toccata and Fugue in D minor', credit: 'Bach, BWV 565' }
  ];
  var trackIndex = 0;
  var playing = false;

  function formatTime(value) {
    if (!isFinite(value) || value < 0) return '--:--';
    var seconds = Math.floor(value);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  function setPlaying(isPlaying) {
    playing = isPlaying;
    player.classList.toggle('is-playing', isPlaying);
    toggle.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
    toggle.setAttribute('aria-label', isPlaying ? 'Pause museum audio' : 'Play museum audio');
    toggle.title = isPlaying ? 'Pause' : 'Play';
  }

  function setMuted(muted) {
    player.classList.toggle('is-muted', muted);
    mute.setAttribute('aria-pressed', muted ? 'true' : 'false');
    mute.setAttribute('aria-label', muted ? 'Unmute museum audio' : 'Mute museum audio');
    mute.title = muted ? 'Unmute' : 'Mute';
  }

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

  function loadTrack(index, autoplay) {
    trackIndex = (index + tracks.length) % tracks.length;
    var track = tracks[trackIndex];
    titleText.textContent = track.title;
    credit.textContent = track.credit;
    time.textContent = '0:00';
    duration.textContent = '--:--';
    seek.value = 0;
    audio.src = 'assets/audio/' + track.file;
    if (autoplay) attemptAutoplay();
  }

  toggle.addEventListener('click', function () {
    if (audio.paused) {
      audio.play().catch(function () {});
    } else {
      audio.pause();
    }
  });

  next.addEventListener('click', function () {
    loadTrack(trackIndex + 1, true);
  });

  mute.addEventListener('click', function () {
    audio.muted = !audio.muted;
  });

  audio.addEventListener('play', function () { setPlaying(true); removeGestureListeners(); });
  audio.addEventListener('pause', function () { setPlaying(false); });
  audio.addEventListener('ended', function () {
    setPlaying(false);
    loadTrack(trackIndex + 1, true);
  });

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

  audio.volume = 0.8;
  audio.muted = false;
  setPlaying(false);
  setMuted(false);
  attemptAutoplay();
})();
