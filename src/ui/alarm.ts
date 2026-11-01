// Aviso sonoro al terminar un temporizador. iPhone no permite vibrar desde la web,
// así que usamos sonido. El AudioContext se crea al pulsar "Iniciar" porque iOS solo
// deja reproducir audio después de un toque del usuario.
let context: AudioContext | null = null;

export function unlockAudio(): void {
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
  } catch {
    context = null;
  }
}

export function playAlarm(): void {
  if (!context) return;
  const start = context.currentTime;
  for (let i = 0; i < 3; i++) {
    for (const [offset, frequency] of [[0, 880], [0.18, 1175]] as const) {
      const at = start + i * 0.8 + offset;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.frequency.value = frequency;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.4, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
      osc.connect(gain).connect(context.destination);
      osc.start(at);
      osc.stop(at + 0.18);
    }
  }
  navigator.vibrate?.([300, 150, 300]);
}
