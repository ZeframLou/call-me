/**
 * ElevenLabs TTS Provider
 *
 * Requests raw PCM (16-bit, mono, 24kHz) so no transcoding is needed.
 */

import type { TTSProvider, TTSConfig } from './types.js';

export class ElevenLabsTTSProvider implements TTSProvider {
  readonly name = 'elevenlabs';
  private apiKey = '';
  private voice = 'JBFqnCBsd6RMkjVDRZzb'; // premade voice "George"
  private model = 'eleven_flash_v2_5';

  initialize(config: TTSConfig): void {
    if (!config.apiKey) {
      throw new Error('ElevenLabs API key required (CALLME_ELEVENLABS_API_KEY)');
    }
    this.apiKey = config.apiKey;
    this.voice = config.voice || this.voice;
    this.model = config.model || this.model;
    console.error(`TTS provider: ElevenLabs (${this.model}, voice: ${this.voice})`);
  }

  private async request(text: string): Promise<Response> {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(this.voice)}/stream?output_format=pcm_24000`,
      {
        method: 'POST',
        headers: { 'xi-api-key': this.apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: this.model }),
      }
    );
    if (!res.ok || !res.body) {
      throw new Error(`ElevenLabs TTS failed: ${res.status} ${await res.text()}`);
    }
    return res;
  }

  async synthesize(text: string): Promise<Buffer> {
    const res = await this.request(text);
    return Buffer.from(await res.arrayBuffer());
  }

  async *synthesizeStream(text: string): AsyncGenerator<Buffer> {
    const reader = (await this.request(text)).body!.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) yield Buffer.from(value);
      }
    } finally {
      reader.releaseLock();
    }
  }
}
