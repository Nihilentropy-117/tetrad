import { session, type Command } from "./match";
const { dispatch } = session();
self.onmessage = ({ data }: MessageEvent<Command>) => self.postMessage(dispatch(data));
