// Synthesized sound effects: every thud, clink and boom is made by the
// Web Audio API in code, so the game ships no audio files and loads nothing.
export function createAudio() {
  let context = null;

  function ensure() {
    try {
      if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
      if (context.state === 'suspended') void context.resume();
      return context;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type, gain, slideTo) {
    const audio = ensure();
    if (!audio) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + dur);
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  }

  function noise(dur, gain, low) {
    const audio = ensure();
    if (!audio) return;
    const length = Math.floor(audio.sampleRate * dur);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const amp = audio.createGain();
    amp.gain.value = gain;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(audio.destination);
    source.start();
  }

  return {
    unlock() { ensure(); },
    punch() { noise(0.09, 0.5, 900); tone(140, 0.08, 'sine', 0.5, 60); },
    kick() { noise(0.13, 0.6, 600); tone(100, 0.12, 'sine', 0.6, 45); },
    block() { tone(1200, 0.05, 'square', 0.16, 900); noise(0.04, 0.2, 4000); },
    special() { tone(300, 0.28, 'sawtooth', 0.22, 900); noise(0.2, 0.25, 2400); },
    ko() { noise(0.5, 0.8, 400); tone(70, 0.5, 'sine', 0.8, 30); },
    round() { tone(520, 0.12, 'square', 0.2); tone(780, 0.18, 'square', 0.2); },
  };
}
