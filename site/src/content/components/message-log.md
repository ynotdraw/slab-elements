---
title: Message Log
group: Data
element: '[role=log]'
tags: [slab-message-log]
summary: 'A chat or assistant conversation that stays scrolled to the newest message and announces each one as it arrives, with a button back to the newest once the user scrolls up.'
example: |
  <div class="chat">
    <slab-styled-message-log id="message-log-example" label="Chat with the site lead">
      <p>Morning. Is the north wall ready for the pour?</p>
      <p data-from="me">Forms are braced, and the rebar passed inspection yesterday.</p>
      <p>Good. The first truck is booked for 7:00.</p>
      <p data-from="me">I'll have the pump there by 6:30.</p>
      <p>Cover it tonight if it drops below 40 °F.</p>
      <p data-from="me">Blankets are on site.</p>
    </slab-styled-message-log>

    <form class="chat-compose" data-send="message-log-example">
      <slab-styled-text-field label="Message" name="message" autocomplete="off"></slab-styled-text-field>
      <button class="styled-button styled-button--primary">Send</button>
    </form>
  </div>
usage: |
  <slab-message-log label="Chat with support">
    <p>Hi! How can I help?</p>
    <p>My order hasn't arrived.</p>
  </slab-message-log>
---

Each child is a message, oldest first. Message Log is built on the `log` role, a polite live region, so a screenreader reads each message you add once it's in, without moving focus or interrupting what it's reading. The messages it starts with aren't read. `label` names it.

It scrolls, so give it a `block-size` or a `max-block-size`. It starts at the newest message, and stays there as messages are added or grow, as long as the user is there. Once they scroll up to read, it stays where they left it, and a button appears that takes them back to the newest message. Call `scrollToEnd()` to do the same from code, such as when the user sends a message of their own. It matches `:state(at-end)` while it's at the end.

## Streaming replies

Set `busy` while a reply is still arriving, such as one an assistant streams in a word at a time, and unset it once the reply is whole. A screenreader waits until then and reads the reply once, rather than a word at a time. The log stays at the end as the reply grows.

```js
const log = document.querySelector('slab-message-log');
const reply = document.createElement('p');

log.busy = true;
log.append(reply);

for await (const word of stream) {
  reply.textContent += word;
}

log.busy = false;
```

Safari's VoiceOver doesn't read what's slotted into a live region, so in Safari, and every browser on iOS, Message Log announces each new message itself, once `busy` is unset.

## Jump to latest button

The button reads "Jump to latest", or what `latest-label` says. Slot an icon into `latest-icon` to show it instead of the text. The button is still named by `latest-label`, so leave the icon without a name of its own:

```html
<slab-message-log label="Chat" latest-label="Newest messages">
  <svg slot="latest-icon" aria-hidden="true" viewBox="0 0 16 16">…</svg>
</slab-message-log>
```

It's hidden while the log is at the end, even when your styles set its `display`. Pressing it moves focus to the log, since the button hides.

## Keyboard

| Key                            | What it does                                                                     |
| ------------------------------ | -------------------------------------------------------------------------------- |
| Tab                            | Moves to the log, then to the button that jumps to the newest message, if shown. |
| Arrows, Page Up/Down, Home/End | In the log, scrolls it.                                                          |
| Enter, Space                   | On the button, scrolls to the newest message and moves focus to the log.         |
