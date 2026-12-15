import { session, type Command, type Response } from "./session";
const dispatch = session();
self.onmessage = ({ data }: MessageEvent<Command>) => {
  try {
    self.postMessage(dispatch(data));
  } catch (error) {
    self.postMessage({
      type: "error",
      message:
        error instanceof SyntaxError
          ? "Invalid JSON file"
          : error instanceof Error
            ? error.message
            : "Engine error",
    } satisfies Response);
  }
};
