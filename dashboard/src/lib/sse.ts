export type SseMessage = {
  event: string;
  data: string;
  id?: string;
};

export function createSseParser(onMessage: (message: SseMessage) => void) {
  let buffer = "";
  let event = "message";
  let data: string[] = [];
  let id: string | undefined;

  function dispatch() {
    if (data.length > 0) {
      onMessage({ event, data: data.join("\n"), id });
    }
    event = "message";
    data = [];
    id = undefined;
  }

  function line(text: string) {
    if (text === "") {
      dispatch();
      return;
    }
    if (text.startsWith(":")) {
      return;
    }
    const colon = text.indexOf(":");
    const field = colon === -1 ? text : text.slice(0, colon);
    const value = colon === -1 ? "" : text.slice(colon + 1).replace(/^ /, "");
    if (field === "event") {
      event = value;
    } else if (field === "data") {
      data.push(value);
    } else if (field === "id") {
      id = value;
    }
  }

  return {
    feed(chunk: string) {
      buffer += chunk;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      lines.forEach((text) => line(text.endsWith("\r") ? text.slice(0, -1) : text));
    },
  };
}
