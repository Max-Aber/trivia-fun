// tvChannel.test.ts
// Checks the TV link with a fake channel: sending, receiving, ignoring junk, closing, failing safely.

import { describe, expect, it } from "vitest";
import { type ChannelLike, openTvChannel } from "./tvChannel.ts";
import type { TvMessage } from "./tvMessages.ts";

// A stand-in for BroadcastChannel that records what happens to it.
function makeFakeChannel() {
  const fake = {
    posted: [] as unknown[],
    names: [] as string[],
    isClosed: false,
    channel: {
      postMessage: (message: unknown) => fake.posted.push(message),
      close: () => {
        fake.isClosed = true;
      },
      onmessage: null,
    } as ChannelLike,
    create: (name: string) => {
      fake.names.push(name);
      return fake.channel;
    },
    receive: (data: unknown) => fake.channel.onmessage?.(new MessageEvent("message", { data })),
  };
  return fake;
}

describe("openTvChannel", () => {
  it("opens the named channel and posts sent messages", () => {
    const fake = makeFakeChannel();
    const tv = openTvChannel(() => {}, fake.create);
    tv.send({ type: "tvHello" });
    expect(fake.names).toEqual(["trivia-fun-tv"]);
    expect(fake.posted).toEqual([{ type: "tvHello" }]);
  });

  it("passes valid messages on and silently ignores invalid ones", () => {
    const fake = makeFakeChannel();
    const received: TvMessage[] = [];
    openTvChannel((message) => received.push(message), fake.create);
    fake.receive({ type: "tvState", view: null });
    fake.receive({ type: "tvState", view: { phase: "hacked" } });
    fake.receive("junk");
    expect(received).toEqual([{ type: "tvState", view: null }]);
  });

  it("closes the channel", () => {
    const fake = makeFakeChannel();
    openTvChannel(() => {}, fake.create).close();
    expect(fake.isClosed).toBe(true);
  });

  it("gives a do-nothing channel when the channel cannot be created", () => {
    const tv = openTvChannel(
      () => {},
      () => {
        throw new Error("not supported");
      },
    );
    expect(() => tv.send({ type: "tvHello" })).not.toThrow();
    expect(() => tv.close()).not.toThrow();
  });
});
