import assert from "node:assert/strict";
import test from "node:test";
import { copyText } from "./Clipboard.mjs";

/** @param {{ embedded?: boolean, command: () => boolean, write?: () => Promise<void> }} options */
function fixture({ embedded = false, command, write }) {
  const events = [];
  const field = {
    style: {},
    focus() {},
    select() {},
    remove: () => events.push("remove"),
  };
  const win = {
    document: {
      body: { appendChild() {} },
      activeElement: { focus: () => events.push("restore") },
      createElement: () => field,
      execCommand(name) {
        events.push([name, field.value]);
        return command();
      },
    },
    navigator: {
      clipboard: write && {
        writeText(value) {
          events.push(["write", value]);
          return write();
        },
      },
    },
  };
  win.self = win;
  win.top = embedded ? {} : win;
  return {
    win: /** @type {Window & typeof globalThis} */ (
      /** @type {unknown} */ (win)
    ),
    events,
  };
}

const blocked = () => {
  throw new Error("Denied");
};

for (const value of ["abcdef1234567890", "192.0.2.18"]) {
  test(`embedded click copies ${value} synchronously`, async () => {
    const { win, events } = fixture({ embedded: true, command: () => true });
    const result = copyText(value, win);
    assert.deepEqual(events, [["copy", value], "remove", "restore"]);
    assert.equal(await result, true);
  });

  test(`rejected clipboard write falls back for ${value}`, async () => {
    const { win, events } = fixture({
      command: () => true,
      write: async () => blocked(),
    });
    assert.equal(await copyText(value, win), true);
    assert.deepEqual(events, [
      ["write", value],
      ["copy", value],
      "remove",
      "restore",
    ]);
  });

  test(`embedded command failure retries with clipboard for ${value}`, async () => {
    const { win, events } = fixture({
      embedded: true,
      command: blocked,
      write: async () => {},
    });
    assert.equal(await copyText(value, win), true);
    assert.deepEqual(events, [
      ["copy", value],
      "remove",
      "restore",
      ["write", value],
    ]);
  });

  test(`blocked copy never reports success for ${value}`, async () => {
    const { win } = fixture({ command: () => false });
    assert.equal(await copyText(value, win), false);
  });
}
