(function () {
  var RECOVERY_KEY = 'futura.bootRecoveryAt';

  function clearStaleCachesAndReload() {
    var tasks = [];
    if ('serviceWorker' in navigator) {
      tasks.push(
        navigator.serviceWorker
          .getRegistrations()
          .then(function (regs) {
            return Promise.all(
              regs.map(function (reg) {
                return reg.unregister();
              })
            );
          })
          .catch(function () {})
      );
    }
    if ('caches' in window) {
      tasks.push(
        caches
          .keys()
          .then(function (keys) {
            return Promise.all(
              keys.map(function (key) {
                return caches.delete(key);
              })
            );
          })
          .catch(function () {})
      );
    }
    Promise.all(tasks).finally(function () {
      window.location.reload();
    });
  }

  function showManualRetry(splash) {
    if (splash.querySelector('.boot-retry-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'boot-retry-btn';
    btn.textContent = 'Taking too long? Tap to refresh';
    btn.addEventListener('click', function () {
      btn.disabled = true;
      btn.textContent = 'Refreshing...';
      clearStaleCachesAndReload();
    });
    splash.appendChild(btn);
  }

  function handleStuckBoot() {
    var splash = document.querySelector('.boot-splash');
    if (!splash) return;

    try {
      var last = Number(sessionStorage.getItem(RECOVERY_KEY) || '0');
      var now = Date.now();
      if (!last || now - last > 30000) {
        sessionStorage.setItem(RECOVERY_KEY, String(now));
        clearStaleCachesAndReload();
        return;
      }
    } catch (_err) {
      // Ignore sessionStorage restrictions in private mode
    }
    showManualRetry(splash);
  }

  window.addEventListener(
    'error',
    function (event) {
      var target = event && event.target;
      if (target && target.tagName === 'SCRIPT') {
        handleStuckBoot();
      }
    },
    true
  );

  window.setTimeout(handleStuckBoot, 5000);
})();
