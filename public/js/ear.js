// Runs beside the page, on the audio thread, and hands over the microphone in small pieces (about 40 ms each).
registerProcessor('ear', class extends AudioWorkletProcessor {
  constructor() { super(); this.box = new Float32Array(2048); this.at = 0; }
  process([[wave]]) {
    for (let i = 0; wave && i < wave.length; i++) {
      this.box[this.at++] = wave[i];
      if (this.at === this.box.length) { this.port.postMessage(this.box.slice()); this.at = 0; }
    }
    return true;
  }
});
