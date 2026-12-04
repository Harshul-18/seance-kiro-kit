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
}

// Module state
let audioContext: AudioContext | null = null;
let ggwaveInstance: any = null;
let ggwaveModule: any = null;
let isListening = false;
let currentStream: MediaStream | null = null;
let processorNode: ScriptProcessorNode | null = null;
let sourceNode: MediaStreamAudioSourceNode | null = null;
let wasListeningBeforeSend = false;
let callbacks: ModemCallbacks | null = null;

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
  if (audioContext && ggwaveInstance) {
    return; // Already initialized
  }

  // Create AudioContext (requires user gesture)
  audioContext = new AudioContext();

  // Load ggwave WASM module
  ggwaveModule = await ggwaveFactory();

  // Create ggwave instance with matching sample rates
  const params = ggwaveModule.getDefaultParameters();
  params.sampleRateInp = audioContext.sampleRate;
  params.sampleRateOut = audioContext.sampleRate;
  
  ggwaveInstance = ggwaveModule.init(params);
}

/**
 * Send a message as audio.
 * Temporarily pauses listening if active, then resumes after sending.
 */
export async function send(text: string): Promise<void> {
  if (!audioContext || !ggwaveInstance || !ggwaveModule) {
    throw new Error('Modem not initialized. Call init() first.');
  }

  if (text.length > MAX_PAYLOAD) {
    throw new Error(`Message too long: ${text.length} > ${MAX_PAYLOAD}`);
  }

  // Pause listening during send
  wasListeningBeforeSend = isListening;
  if (isListening) {
    stop();
  }

  // Encode text to waveform
  const waveform = ggwaveModule.encode(
    ggwaveInstance,
    text,
    ggwaveModule.ProtocolId.GGWAVE_PROTOCOL_AUDIBLE_FAST,
    10 // volume
  );

  // Create audio buffer
  const buffer = audioContext.createBuffer(
    1, // mono
    waveform.length,
    audioContext.sampleRate
  );
  buffer.copyToChannel(waveform, 0);

  // Play the buffer
  await new Promise<void>((resolve) => {
    const source = audioContext!.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContext!.destination);
    source.onended = () => {
      // Resume listening if it was active before
      if (wasListeningBeforeSend && callbacks) {
        listen(callbacks);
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
  if (!audioContext || !ggwaveInstance || !ggwaveModule) {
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
      
      // Create script processor for audio analysis
      processorNode = audioContext!.createScriptProcessor(4096, 1, 1);
      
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
        
        // Try to decode message from audio
        const result = ggwaveModule.decode(ggwaveInstance, inputData);
        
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
      isListening = false;
      callbacks = null;
      throw new Error(`Failed to access microphone: ${err.message}`);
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
