/**
 * Push-to-talk WebRTC voice chat.
 * - Lazy mic permission: only requests getUserMedia on first Hold-to-Speak.
 * - Auto-ducking: drops room audio to 20% while Tamil caller speaks.
 */
export class VoiceManager {
  constructor() {
    this.micStream = null;
    this.audioCtx = null;
    this.remoteAudioEls = [];
    this.ducked = false;
  }

  async ensureMic() {
    if (this.micStream) return this.micStream;
    if (!navigator?.mediaDevices?.getUserMedia) {
      throw new Error('Microphone not supported in this browser/context (requires HTTPS).');
    }
    this.micStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true }
    });
    this.setMicEnabled(false);
    return this.micStream;
  }

  setMicEnabled(enabled) {
    if (!this.micStream) return;
    for (const track of this.micStream.getAudioTracks()) {
      track.enabled = Boolean(enabled);
    }
  }

  setDucked(ducked) {
    this.ducked = Boolean(ducked);
    const vol = this.ducked ? 0.2 : 1.0;
    for (const el of this.remoteAudioEls) {
      try {
        el.volume = vol;
      } catch {
        // iOS ignores audio.volume
      }
    }
  }

  destroy() {
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) track.stop();
      this.micStream = null;
    }
    this.remoteAudioEls = [];
  }
}
