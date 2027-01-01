import { createServer } from "node:net";

/** A port nobody uses, so a check never looks at another server */
export const freePort = () =>
  new Promise((done, fail) => {
    const server = createServer()
      .once("error", fail)
      .listen(0, () => {
        const { port } = server.address();
        server.close(() => done(port));
      });
  });
