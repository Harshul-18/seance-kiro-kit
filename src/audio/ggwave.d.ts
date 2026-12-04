/**
 * Type declarations for ggwave npm package.
 * encode() returns Int8Array (raw float32 bytes), not Float32Array.
 * decode() expects Int8Array view of float32 samples.
 */

declare module 'ggwave' {
  export interface GGWaveParameters {
    sampleRateInp: number;
    sampleRateOut: number;
    operatingMode: number;
  }

  export interface GGWaveModule {
    getDefaultParameters(): GGWaveParameters;
    init(params: GGWaveParameters): number; // returns 0 for first instance — 0 is valid
    encode(
      instance: number,
      text: string,
      protocolId: number,
      volume: number
    ): Int8Array; // Raw float32 bytes, convert with new Float32Array(waveform.buffer.slice(...))
    decode(instance: number, samples: Int8Array): Uint8Array | null; // Must receive Int8Array view of float32 samples
    ProtocolId: {
      GGWAVE_PROTOCOL_AUDIBLE_FAST: number;
      GGWAVE_PROTOCOL_AUDIBLE_NORMAL: number;
    };
    GGWAVE_OPERATING_MODE_USE_DSS: number;
  }

  export default function ggwaveFactory(): Promise<GGWaveModule>;
}
