'use strict';

// Одна музыкальная шина. Часы AudioContext идут вместе с воспроизведением,
// поэтому пауза вкладки не перематывает партию и не меняет фазу цикла.
NightEdit.createScorePlayer = function createScorePlayer(context, output) {
  const { create, rate } = NightEdit.instruments;
  let current = null, timer = null, paused = false;

  function stopTimer() {
    clearInterval(timer);
    timer = null;
  }

  function fadeOut(track) {
    stopTimer();
    track.request?.abort();
    const now = context.currentTime;
    const gain = track.bus.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0, now, .085);
    for (const source of track.sources) source.stop(now + .52);
  }

  function enqueue(track, buffer, loop = false) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.connect(track.bus);
    track.sources.add(source);
    source.onended = () => {
      source.disconnect();
      track.sources.delete(source);
      if (track !== current && !track.sources.size) track.bus.disconnect();
    };
    track.time = Math.max(track.time, context.currentTime + .016);
    source.start(track.time);
    track.time += buffer.duration;
  }

  // Считаем только ближайшие доли секунды, без декодирования всей
  // партитуры в память. Длинный кадр не запускает пропущенные блоки разом.
  function fill() {
    if (paused || !current?.synth || current.ended) return;
    const track = current;
    const until = context.currentTime + .65;
    while (track.time < until) {
      const channels = track.synth.next(rate / 4);
      if (!channels) {
        track.ended = true;
        stopTimer();
        return;
      }
      const buffer = context.createBuffer(2, channels[0].length, rate);
      for (let i = 0; i < 2; i++) buffer.getChannelData(i).set(channels[i]);
      enqueue(track, buffer);
    }
    if (timer === null) timer = setInterval(fill, 110);
  }

  function start(track, buffer) {
    if (current !== track) return;
    track.time = context.currentTime + .038;
    track.bus.gain.value = 0;
    track.bus.gain.setTargetAtTime(1, context.currentTime, track.song.loop ? .14 : .055);
    if (buffer) enqueue(track, buffer, track.song.loop);
    else {
      track.synth = create(track.song, track.options);
      fill();
    }
  }

  async function load(track, path) {
    const request = track.request = new AbortController();
    const timeout = setTimeout(() => request.abort(), 4500);
    try {
      const response = await fetch(path, { signal: request.signal });
      if (!response.ok) throw Error('HTTP ' + response.status);
      const buffer = await context.decodeAudioData(await response.arrayBuffer());
      start(track, buffer);
    } catch (error) {
      if (current !== track) return;
      console.warn('Не удалось прочитать ' + path + '. Звучит встроенная тема.', error);
      start(track);
    } finally {
      clearTimeout(timeout);
    }
  }

  function play(options) {
    const { id, page, run } = options;
    if (current?.song.id === id && current.options.run === run) {
      current.options = options;
      current.synth?.setPage(page, options.room);
      return;
    }
    if (current) fadeOut(current);
    const bus = context.createGain();
    bus.connect(output);
    const song = NightEdit.score.songs[id];
    current = { options, song, bus, sources: new Set(), ended: false };
    const path = NightEdit.musicFiles?.[id];
    if (path && typeof fetch === 'function' && typeof AbortController === 'function') load(current, path);
    else start(current);
  }

  function pause(value) {
    paused = value;
    if (paused) stopTimer();
    else fill();
  }

  return { play, pause };
};
