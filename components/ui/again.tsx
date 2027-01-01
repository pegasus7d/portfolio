import type { ComponentType } from "react";

const status = (file: string) =>
  fetch(file, { method: "HEAD" }).then(
    (answer) => answer.status,
    () => 0,
  );

/** For each error of a file that did not arrive: the way to ask for that file once more */
const ways = new WeakMap<object, () => Promise<void>>();

/**
 * Put it inside next/dynamic, around the import, for a part that a visitor would miss:
 * `dynamic(() => again(() => import("./Scales")))`. next/dynamic keeps a failure for ever, so the part would stay away until the
 * page is loaded again. With this, the <Safe> around it can say so and bring it back in its place. Leave it out for a picture.
 */
export async function again<P extends object = object>(load: () => Promise<{ default: ComponentType<P> }>) {
  try {
    return await load();
  } catch (error) {
    let Part: ComponentType<P> | undefined;
    const problem = error instanceof Error ? error : new Error(String(error));
    ways.set(problem, async () => {
      try {
        Part = (await load()).default;
      } catch (still) {
        // A newer version of the site has other files, so only a new page helps
        const file = /\/_next\/\S+\.js/.exec(problem.message)?.[0];
        if (file && (await status(file)) === 404) location.reload();
        throw still;
      }
    });
    return {
      default: function Late(props: P) {
        if (!Part) throw problem;
        return <Part {...props} />;
      },
    };
  }
}

/** How to ask once more for what is missing. Nothing when something else broke, such as our own code. */
export const wayBack = (error: unknown) => (error instanceof Error ? ways.get(error) : undefined);
