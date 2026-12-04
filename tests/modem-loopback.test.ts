/**
 * Modem loopback test: encode → decode round trip through ggwave.
 * This prevents regressions of Int8Array/Float32Array conversion bugs.
 */

import { describe, it, expect } from 'vitest';
import ggwaveFactory from 'ggwave';
import { encode } from '../src/core/frame';

describe('modem loopback', () => {
  it('ggwave encode → decode round trip', async () => {
    const ggwave = await ggwaveFactory();
    const params = ggwave.getDefaultParameters();
    params.sampleRateInp = params.sampleRateOut = 48000;
    const instance = ggwave.init(params);

    const testFrame = encode(42, 'HELLO WORLD');
    
    // Encode to Int8Array of float32 bytes
    const waveform: Int8Array = ggwave.encode(
      instance,
      testFrame,
      ggwave.ProtocolId.GGWAVE_PROTOCOL_AUDIBLE_FAST,
      10
    );
    
    // Convert Int8Array to Float32Array (bug fix #2)
    const floatSamples = new Float32Array(
      waveform.buffer.slice(waveform.byteOffset, waveform.byteOffset + waveform.byteLength)
    );
    
    // Feed in 1024-sample chunks (matching modem.ts buffer size, bug fix #3)
    let decoded: string | null = null;
    for (let i = 0; i < floatSamples.length; i += 1024) {
      const chunk = floatSamples.slice(i, Math.min(i + 1024, floatSamples.length));
      
      // Convert Float32Array chunk to Int8Array view (bug fix #3)
      const int8View = new Int8Array(chunk.buffer);
      const result = ggwave.decode(instance, int8View);
      
      if (result && result.length > 0) {
        decoded = new TextDecoder('utf-8').decode(result);
        break;
      }
    }
    
    expect(decoded).toBe(testFrame);
  });

  it('ggwave handles empty message', async () => {
    const ggwave = await ggwaveFactory();
    const params = ggwave.getDefaultParameters();
    params.sampleRateInp = params.sampleRateOut = 48000;
    const instance = ggwave.init(params);

    const testFrame = encode(0, ''); // empty body
    
    const waveform: Int8Array = ggwave.encode(
      instance,
      testFrame,
      ggwave.ProtocolId.GGWAVE_PROTOCOL_AUDIBLE_FAST,
      10
    );
    
    const floatSamples = new Float32Array(
      waveform.buffer.slice(waveform.byteOffset, waveform.byteOffset + waveform.byteLength)
    );
    
    let decoded: string | null = null;
    for (let i = 0; i < floatSamples.length; i += 1024) {
      const chunk = floatSamples.slice(i, Math.min(i + 1024, floatSamples.length));
      const int8View = new Int8Array(chunk.buffer);
      const result = ggwave.decode(instance, int8View);
      
      if (result && result.length > 0) {
        decoded = new TextDecoder('utf-8').decode(result);
        break;
      }
    }
    
    expect(decoded).toBe(testFrame);
  });

  it('ggwave handles max length message', async () => {
    const ggwave = await ggwaveFactory();
    const params = ggwave.getDefaultParameters();
    params.sampleRateInp = params.sampleRateOut = 48000;
    const instance = ggwave.init(params);

    // 135 chars (MAX_BODY)
    const longBody = 'X'.repeat(135);
    const testFrame = encode(100, longBody);
    
    const waveform: Int8Array = ggwave.encode(
      instance,
      testFrame,
      ggwave.ProtocolId.GGWAVE_PROTOCOL_AUDIBLE_FAST,
      10
    );
    
    const floatSamples = new Float32Array(
      waveform.buffer.slice(waveform.byteOffset, waveform.byteOffset + waveform.byteLength)
    );
    
    let decoded: string | null = null;
    for (let i = 0; i < floatSamples.length; i += 1024) {
      const chunk = floatSamples.slice(i, Math.min(i + 1024, floatSamples.length));
      const int8View = new Int8Array(chunk.buffer);
      const result = ggwave.decode(instance, int8View);
      
      if (result && result.length > 0) {
        decoded = new TextDecoder('utf-8').decode(result);
        break;
      }
    }
    
    expect(decoded).toBe(testFrame);
  });
});
