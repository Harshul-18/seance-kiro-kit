/**
 * Type declarations for ggwave npm package.
 */

declare module 'ggwave' {
  export interface GGWaveParameters {
    sampleRateInp: number;
    sampleRateOut: number;
  }

  export interface GGWaveInstance {
    // Opaque instance type
  }

  export interface GGWaveModule {
    getDefaultParameters(): GGWaveParameters;
    init(params: GGWaveParameters): GGWaveInstance;
    encode(
      instance: GGWaveInstance,
      text: string,
      protocolId: number,
      volume: number
    ): Float32Array;
    decode(instance: GGWaveInstance, samples: Float32Array): Uint8Array | null;
    ProtocolId: {
      GGWAVE_PROTOCOL_AUDIBLE_FAST: number;
    };
  }

  export default function ggwaveFactory(): Promise<GGWaveModule>;
}
