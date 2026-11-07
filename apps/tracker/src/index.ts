import { app } from "./app";
import { consumeQueue } from "./writer";

export { app };

export default {
  fetch: app.fetch,
  queue: consumeQueue,
};
