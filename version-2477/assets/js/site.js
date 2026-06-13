(function () {
  function ready(callback) {
    if (document.readyState !== 'loading') {
      callback();
      return;
    }

    document.addEventListener('DOMContentLoaded', callback);
  }

  function normalize(value) {
    return (value || '').toString().trim().toLowerCase();
  }

  function setupMobileNav() {
    var button = document.querySelector('.mobile-menu-button');
    var nav = document.querySelector('.mobile-nav');

    if (!button || !nav) {
      return;
    }

    button.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      button.textContent = open ? '×' : '☰';
    });
  }

  function setupHero() {
    var slides = Array.prototype.slice.call(document.querySelectorAll('[data-hero-slide]'));
    var dots = Array.prototype.slice.call(document.querySelectorAll('[data-hero-dot]'));
    var next = document.querySelector('.hero-next');
    var prev = document.querySelector('.hero-prev');

    if (!slides.length) {
      return;
    }

    var active = 0;
    var timer = null;

    function show(index) {
      active = (index + slides.length) % slides.length;

      slides.forEach(function (slide, slideIndex) {
        slide.classList.toggle('is-active', slideIndex === active);
      });

      dots.forEach(function (dot, dotIndex) {
        dot.classList.toggle('is-active', dotIndex === active);
      });
    }

    function start() {
      stop();
      timer = window.setInterval(function () {
        show(active + 1);
      }, 5000);
    }

    function stop() {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    if (next) {
      next.addEventListener('click', function () {
        show(active + 1);
        start();
      });
    }

    if (prev) {
      prev.addEventListener('click', function () {
        show(active - 1);
        start();
      });
    }

    dots.forEach(function (dot, index) {
      dot.addEventListener('click', function () {
        show(index);
        start();
      });
    });

    start();
  }

  function setupFiltering() {
    var input = document.querySelector('.filter-input');

    if (!input) {
      return;
    }

    var cards = Array.prototype.slice.call(document.querySelectorAll('.movie-card'));
    var count = document.querySelector('[data-result-count]');
    var params = new URLSearchParams(window.location.search);
    var initialQuery = params.get('q');

    function filter() {
      var query = normalize(input.value);
      var visibleCount = 0;

      cards.forEach(function (card) {
        var text = normalize(card.getAttribute('data-search'));
        var visible = !query || text.indexOf(query) !== -1;
        card.style.display = visible ? '' : 'none';

        if (visible) {
          visibleCount += 1;
        }
      });

      if (count) {
        count.textContent = visibleCount + ' 部影片';
      }
    }

    if (initialQuery) {
      input.value = initialQuery;
    }

    input.addEventListener('input', filter);
    filter();
  }

  function setupPlayers() {
    var players = Array.prototype.slice.call(document.querySelectorAll('[data-player]'));

    players.forEach(function (shell) {
      var video = shell.querySelector('video');
      var button = shell.querySelector('.player-start');
      var status = shell.querySelector('[data-player-status]');
      var hlsInstance = null;

      if (!video || !button) {
        return;
      }

      function setStatus(message) {
        if (status) {
          status.textContent = message;
        }
      }

      function playVideo() {
        var playPromise = video.play();

        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {
            setStatus('浏览器阻止了自动播放，请再次点击视频控件。');
          });
        }
      }

      function loadSource() {
        var source = video.getAttribute('data-src');

        if (!source) {
          setStatus('当前影片未配置播放源。');
          return;
        }

        if (shell.getAttribute('data-ready') === 'true') {
          shell.classList.add('is-playing');
          playVideo();
          return;
        }

        shell.setAttribute('data-ready', 'true');
        setStatus('正在加载播放源...');

        if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = source;
          video.addEventListener('loadedmetadata', function () {
            shell.classList.add('is-playing');
            playVideo();
          }, { once: true });
          return;
        }

        if (window.Hls && window.Hls.isSupported()) {
          hlsInstance = new window.Hls({
            enableWorker: true,
            lowLatencyMode: true,
            backBufferLength: 90
          });

          hlsInstance.loadSource(source);
          hlsInstance.attachMedia(video);

          hlsInstance.on(window.Hls.Events.MANIFEST_PARSED, function () {
            shell.classList.add('is-playing');
            playVideo();
          });

          hlsInstance.on(window.Hls.Events.ERROR, function (eventName, data) {
            if (data && data.fatal) {
              setStatus('播放源加载失败，请稍后重试或更换浏览器。');
            }
          });
          return;
        }

        video.src = source;
        shell.classList.add('is-playing');
        setStatus('当前浏览器可能不支持 HLS 播放，请使用 Safari、Chrome 或 Edge。');
        playVideo();
      }

      button.addEventListener('click', loadSource);
      video.addEventListener('play', function () {
        shell.classList.add('is-playing');
      });
      video.addEventListener('ended', function () {
        if (hlsInstance) {
          hlsInstance.stopLoad();
        }
      });
    });
  }

  ready(function () {
    setupMobileNav();
    setupHero();
    setupFiltering();
    setupPlayers();
  });
})();
