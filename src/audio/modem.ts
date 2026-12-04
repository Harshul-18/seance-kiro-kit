/**
 * Audio modem using ggwave for sound-based communication.
 * 
 * CRITICAL: Call init() only after a user gesture (button click).
 * AudioContext requires user interaction to avoid autoplay restrictions.
 */

import ggwaveFactory from 'ggwave';

export const MAX_PAYLOAD = 140; // ggwave default kMaxLengthVarible

export interface ModemCallbacks {
  onMessage: (text: string) => void;
  onLevel: (level: number) => void; // 0–1 RMS level for candle meter
  onError?: (error: string) => void; // Optional error callback
}

// Module state
let audioContext: AudioContext | null = null;
let ggwaveInstance: any = null;
let ggwaveModule: any = null;
let ggwaveInitialized = false; // FIX #1: Track initialization separately since instance can be 0
let isListening = false;
let currentStream: MediaStream | null = null;
let processorNode: ScriptProcessorNode | null = null;
let sourceNode: MediaStreamAudioSourceNode | null = null;
let wasListeningBeforeSend = false;
let callbacks: ModemCallbacks | null = null;
let savedCallbacks: ModemCallbacks | null = null; // FIX #4: Save callbacks before stop()

/**
 * Check if modem is available in this browser.
 */
export function isAvailable(): boolean {
  return !!(
    typeof AudioContext !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === 'function'
  );
}

/**
 * Initialize the modem. MUST be called after a user gesture.
 * Creates AudioContext and loads ggwave WASM module.
 */
export async function init(): Promise<void> {
  if (ggwaveInitialized) {
    return; // Already initialized
  }

  // Create AudioContext (requires user gesture)
  audioContext = new AudioContext();
  // Safari can start the context suspended even inside a tap; resume it now,
  // while we are still in the user gesture.
  void audioContext.resume();

  // Load ggwave WASM module
  ggwaveModule = await ggwaveFactory();

  // Create ggwave instance with matching sample rates
  const params = ggwaveModule.getDefaultParameters();
  params.sampleRateInp = audioContext.sampleRate;
  params.sampleRateOut = audioContext.sampleRate;
  
  ggwaveInstance = ggwaveModule.init(params);
  ggwaveInitialized = true;
}

/**
 * Send a message as audio.
 * Temporarily pauses listening if active, then resumes after sending.
 */
export async function send(text: string): Promise<void> {
  if (!ggwaveInitialized || !audioContext || !ggwaveModule) {
    throw new Error('Modem not initialized. Call init() first.');
  }

  if (text.length > MAX_PAYLOAD) {
    throw new Error(`Message too long: ${text.length} > ${MAX_PAYLOAD}`);
  }

  await audioContext.resume();

  // FIX #4: Save callbacks before stopping
  wasListeningBeforeSend = isListening;
  savedCallbacks = callbacks;
  if (isListening) {
    stop();
  }

  // Encode text to waveform (returns Int8Array of float32 bytes)
  const waveform: Int8Array = ggwaveModule.encode(
    ggwaveInstance,
    text,
    ggwaveModule.ProtocolId.GGWAVE_PROTOCOL_AUDIBLE_FAST,
    50 // volume
  );

  // FIX #2: Convert Int8Array to Float32Array
  // Create a fresh ArrayBuffer copy to avoid SharedArrayBuffer type conflict
  const srcView = new Uint8Array(waveform.buffer, waveform.byteOffset, waveform.byteLength);
  const copied = Uint8Array.from(srcView);
  const floatSamples = new Float32Array(copied.buffer);

  // Create audio buffer
  const buffer = audioContext.createBuffer(
    1, // mono
    floatSamples.length,
    audioContext.sampleRate
  );
  buffer.copyToChannel(floatSamples as Float32Array<ArrayBuffer>, 0);

  // Play the buffer
  await new Promise<void>((resolve) => {
    const source = audioContext!.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContext!.destination);
    source.onended = () => {
      // FIX #4: Resume listening with saved callbacks
      if (wasListeningBeforeSend && savedCallbacks) {
        listen(savedCallbacks);
      }
      resolve();
    };
    source.start();
  });
}

/**
 * Start listening for incoming messages.
 * Calls onMessage when a valid message is decoded.
 * Calls onLevel continuously with RMS audio level (0-1).
 */
export function listen(cb: ModemCallbacks): void {
  if (!ggwaveInitialized || !audioContext || !ggwaveModule) {
    throw new Error('Modem not initialized. Call init() first.');
  }

  if (isListening) {
    return; // Already listening
  }

  callbacks = cb;
  isListening = true;

  // Request microphone with echo cancellation OFF
  navigator.mediaDevices
    .getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    })
    .then((stream) => {
      currentStream = stream;
      sourceNode = audioContext!.createMediaStreamSource(stream);
      
      // FIX #3: Use 1024 buffer size instead of 4096
      processorNode = audioContext!.createScriptProcessor(1024, 1, 1);
      
      processorNode.onaudioprocess = (event) => {
        const inputData = event.inputBuffer.getChannelData(0);
        
        // Calculate RMS level for the candle meter
        let sum = 0;
        for (let i = 0; i < inputData.length; i++) {
          const sample = inputData[i] ?? 0;
          sum += sample * sample;
        }
        const rms = Math.sqrt(sum / inputData.length);
        callbacks?.onLevel(rms);
        
        // FIX #3: Convert Float32Array to Int8Array view for ggwave.decode
        const int8View = new Int8Array(inputData.buffer);
        const result = ggwaveModule.decode(ggwaveInstance, int8View);
        
        if (result && result.length > 0) {
          try {
            const decoded = new TextDecoder('utf-8').decode(result);
            if (decoded) {
              callbacks?.onMessage(decoded);
            }
          } catch (err) {
            // Ignore decode errors
          }
        }
      };
      
      // Connect the nodes (but don't connect to destination - we don't want to hear ourselves)
      sourceNode.connect(processorNode);
      processorNode.connect(audioContext!.destination);
    })
    .catch((err) => {
      // FIX #5: Don't throw; report via callback
      isListening = false;
      callbacks = null;
      if (cb.onError) {
        cb.onError(`The spirits cannot hear you (microphone blocked): ${err.message}`);
      }
    });
}

/**
 * Stop listening and release microphone.
 */
export function stop(): void {
  isListening = false;
  callbacks = null;

  if (processorNode) {
    processorNode.disconnect();
    processorNode = null;
  }

  if (sourceNode) {
    sourceNode.disconnect();
    sourceNode = null;
  }

  if (currentStream) {
    currentStream.getTracks().forEach((track) => track.stop());
    currentStream = null;
  }
}
