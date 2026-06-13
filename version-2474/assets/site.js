(function () {
  var header = document.querySelector('[data-site-header]');
  var menuButton = document.querySelector('[data-menu-button]');
  var mobileNav = document.querySelector('[data-mobile-nav]');

  function updateHeader() {
    if (!header) {
      return;
    }
    if (window.scrollY > 16) {
      header.classList.add('is-scrolled');
    } else {
      header.classList.remove('is-scrolled');
    }
  }

  if (header) {
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
  }

  if (menuButton && mobileNav) {
    menuButton.addEventListener('click', function () {
      mobileNav.classList.toggle('is-open');
    });
  }

  document.querySelectorAll('[data-hero]').forEach(function (hero) {
    var slides = Array.prototype.slice.call(hero.querySelectorAll('[data-hero-slide]'));
    var dots = Array.prototype.slice.call(hero.querySelectorAll('[data-hero-dot]'));
    var current = 0;

    function setSlide(index) {
      if (!slides.length) {
        return;
      }
      current = (index + slides.length) % slides.length;
      slides.forEach(function (slide, slideIndex) {
        slide.classList.toggle('is-active', slideIndex === current);
      });
      dots.forEach(function (dot, dotIndex) {
        dot.classList.toggle('is-active', dotIndex === current);
      });
    }

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        var index = parseInt(dot.getAttribute('data-hero-dot'), 10);
        setSlide(index);
      });
    });

    if (slides.length > 1) {
      setInterval(function () {
        setSlide(current + 1);
      }, 5200);
    }
  });

  document.querySelectorAll('[data-filter-panel]').forEach(function (panel) {
    var root = panel.closest('.container') || document;
    var input = panel.querySelector('[data-card-search]');
    var chips = Array.prototype.slice.call(panel.querySelectorAll('[data-filter-chip]'));
    var cards = Array.prototype.slice.call(root.querySelectorAll('[data-movie-card]'));
    var empty = root.querySelector('[data-empty-message]');
    var activeValue = '全部';

    function applyFilter() {
      var keyword = input ? input.value.trim().toLowerCase() : '';
      var visible = 0;
      cards.forEach(function (card) {
        var haystack = (card.getAttribute('data-search') || '').toLowerCase();
        var matchesKeyword = !keyword || haystack.indexOf(keyword) !== -1;
        var matchesChip = activeValue === '全部' || haystack.indexOf(activeValue.toLowerCase()) !== -1;
        var show = matchesKeyword && matchesChip;
        card.classList.toggle('is-hidden', !show);
        if (show) {
          visible += 1;
        }
      });
      if (empty) {
        empty.classList.toggle('is-visible', visible === 0);
      }
    }

    if (input) {
      input.addEventListener('input', applyFilter);
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        activeValue = chip.getAttribute('data-filter-chip') || '全部';
        chips.forEach(function (item) {
          item.classList.toggle('is-active', item === chip);
        });
        applyFilter();
      });
    });
  });

  function createSearchResult(movie) {
    var card = document.createElement('article');
    card.className = 'search-result-card';
    card.innerHTML = [
      '<a href="' + movie.url + '"><img src="' + movie.image + '" alt="' + escapeHtml(movie.title) + '" loading="lazy"></a>',
      '<div>',
      '<a class="movie-category" href="' + movie.categoryUrl + '">' + escapeHtml(movie.category) + '</a>',
      '<h2><a href="' + movie.url + '">' + escapeHtml(movie.title) + '</a></h2>',
      '<p>' + escapeHtml(movie.description) + '</p>',
      '<div class="movie-meta-line"><span>' + escapeHtml(movie.type) + '</span><span>' + escapeHtml(movie.year) + '</span><span>' + escapeHtml(movie.region) + '</span></div>',
      '</div>'
    ].join('');
    return card;
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  var searchForm = document.querySelector('[data-site-search-form]');
  var searchInput = document.querySelector('[data-site-search-input]');
  var searchResults = document.querySelector('[data-search-results]');

  function runSiteSearch(term) {
    if (!searchResults || !Array.isArray(window.MOVIE_INDEX)) {
      return;
    }
    var keyword = String(term || '').trim().toLowerCase();
    searchResults.innerHTML = '';
    if (!keyword) {
      searchResults.innerHTML = '<div class="empty-message is-visible">请输入关键词开始搜索</div>';
      return;
    }
    var matches = window.MOVIE_INDEX.filter(function (movie) {
      return movie.search.indexOf(keyword) !== -1;
    }).slice(0, 80);
    if (!matches.length) {
      searchResults.innerHTML = '<div class="empty-message is-visible">没有找到相关影片</div>';
      return;
    }
    matches.forEach(function (movie) {
      searchResults.appendChild(createSearchResult(movie));
    });
  }

  if (searchInput && searchResults) {
    var params = new URLSearchParams(window.location.search);
    var query = params.get('q') || '';
    searchInput.value = query;
    runSiteSearch(query);
    if (searchForm) {
      searchForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var value = searchInput.value.trim();
        var url = value ? 'search.html?q=' + encodeURIComponent(value) : 'search.html';
        window.history.replaceState(null, '', url);
        runSiteSearch(value);
      });
    }
  }

  document.querySelectorAll('.movie-player').forEach(function (player) {
    var video = player.querySelector('video');
    var overlay = player.querySelector('.player-overlay');
    var source = player.getAttribute('data-video');
    var prepared = false;
    var resolving = false;

    function prepareVideo(done) {
      if (!video || !source) {
        done();
        return;
      }
      if (prepared) {
        done();
        return;
      }
      if (resolving) {
        setTimeout(function () {
          prepareVideo(done);
        }, 120);
        return;
      }
      resolving = true;

      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = source;
        prepared = true;
        resolving = false;
        done();
        return;
      }

      if (window.Hls && window.Hls.isSupported()) {
        var hls = new window.Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 90
        });
        player._hls = hls;
        hls.loadSource(source);
        hls.attachMedia(video);
        hls.on(window.Hls.Events.MANIFEST_PARSED, function () {
          prepared = true;
          resolving = false;
          done();
        });
        hls.on(window.Hls.Events.ERROR, function () {
          prepared = true;
          resolving = false;
          done();
        });
        return;
      }

      video.src = source;
      prepared = true;
      resolving = false;
      done();
    }

    function playVideo() {
      if (overlay) {
        overlay.classList.add('is-hidden');
      }
      prepareVideo(function () {
        var playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {});
        }
      });
    }

    if (overlay) {
      overlay.addEventListener('click', playVideo);
    }

    if (video) {
      video.addEventListener('play', function () {
        if (overlay) {
          overlay.classList.add('is-hidden');
        }
      });
    }
  });
})();
