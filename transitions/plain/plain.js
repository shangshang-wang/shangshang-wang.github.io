(function () {
  const source = new URL("images/strip.webp", document.currentScript.src).href;
  // Right edges of the eight frames in the packed preview, including their gutters.
  const frameEnds = [384, 694, 1078, 1462, 1846, 2230, 2614, 2998];
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let playback = null;

  function finish() {
    if (!playback) return;
    const { curtain, timer, callbacks } = playback;
    playback = null;
    clearTimeout(timer);
    curtain.remove();
    callbacks.onComplete?.();
  }

  function play(callbacks = {}) {
    finish();
    if (motion.matches) {
      callbacks.onMidpoint?.();
      callbacks.onComplete?.();
      return;
    }

    const curtain = document.createElement("div");
    curtain.className = "studio-bumper";
    curtain.setAttribute("aria-hidden", "true");
    curtain.addEventListener("click", finish);

    const strip = document.createElement("div");
    strip.className = "studio-strip";
    strip.style.setProperty("--strip-image", "url(" + JSON.stringify(source) + ")");
    const frames = frameEnds.map((end, index) => {
      const start = index === 0 ? 0 : frameEnds[index - 1];
      const frame = document.createElement("div");
      frame.className = "studio-frame";
      // Sprite coordinates are measured in units of the original frame height.
      frame.style.setProperty("--frame-width", (end - start) / 384);
      frame.style.setProperty("--frame-offset", -start / 384);
      strip.appendChild(frame);
      return frame;
    });
    curtain.appendChild(strip);
    document.body.appendChild(curtain);

    const session = { curtain, callbacks, timer: 0 };
    playback = session;
    callbacks.onMidpoint?.();

    let shown = 0;
    function reveal() {
      if (playback !== session) return;
      frames[shown].classList.add("is-visible");
      shown += 1;
      if (shown < frames.length) {
        session.timer = setTimeout(reveal, 230);
      } else {
        session.timer = setTimeout(() => {
          curtain.classList.add("is-exiting");
          session.timer = setTimeout(finish, 240);
        }, 580);
      }
    }

    // Skip a stalled image load. A late decode must not restart a skipped intro.
    session.timer = setTimeout(finish, 4000);
    const image = new Image();
    image.src = source;
    image.decode().then(() => {
      if (playback !== session) return;
      clearTimeout(session.timer);
      reveal();
    }).catch(() => {
      if (playback === session) finish();
    });
  }

  motion.addEventListener("change", () => {
    if (motion.matches) finish();
  });
  window.SELFHOOD_TRANSITION = { id: "plain", play, skip: finish, isActive: () => playback !== null };
})();
