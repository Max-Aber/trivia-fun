// tvChannel.ts
// The only file that touches BroadcastChannel: it links the host window and the TV window.
// Every incoming message is checked by parseTvMessage; anything invalid is silently ignored.
// If the browser has no BroadcastChannel, the link quietly does nothing instead of crashing.

import { type TvMessage, parseTvMessage } from "./tvMessages.ts";

// Both windows open the channel under this name.
const TV_CHANNEL_NAME = "trivia-fun-tv";

// What the rest of the app uses to talk over the TV link.
export interface TvChannel {
  send(message: TvMessage): void;
  close(): void;
}

// The smallest part of BroadcastChannel we use, so tests can pass a fake.
export interface ChannelLike {
  postMessage(message: unknown): void;
  close(): void;
  onmessage: ((event: MessageEvent) => void) | null;
}

// Opens the TV link. Only valid messages reach onMessage. Never throws.
export function openTvChannel(
  onMessage: (message: TvMessage) => void,
  createChannel: (name: string) => ChannelLike = (name) => new BroadcastChannel(name),
): TvChannel {
  let channel: ChannelLike;
  try {
    channel = createChannel(TV_CHANNEL_NAME);
  } catch {
    // No BroadcastChannel (old browser or blocked): the game still works, just without a TV.
    return { send: () => {}, close: () => {} };
  }
  channel.onmessage = (event) => {
    const message = parseTvMessage(event.data);
    if (message !== null) {
      onMessage(message);
    }
  };
  return {
    send: (message) => {
      try {
        channel.postMessage(message);
      } catch {
        // Sending after close throws; the TV simply misses that update.
      }
    },
    close: () => {
      channel.onmessage = null;
      channel.close();
    },
  };
}
