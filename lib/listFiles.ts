import { Stats, lstatSync, readdirSync, realpathSync, statSync } from 'fs';
import { join, relative } from 'path';

// Far more than the game has: this stops at a link to a whole disk.
const MAXIMUM = 200000;

// Every file in `source`'s art folders, as paths from it. The rest of the game
//  is left alone. Linked folders are followed, but only once every real one
//  has been read, so a link never takes the place of what it leads to.
export const listFiles = (
  source: string,
  report: (message: string) => void
): string[] => {
  const files: string[] = [],
    visited = new Set<string>(),
    links: string[] = [],
    queue = [source],
    attempt = (path: string, look: () => void) => {
      try {
        look();
      } catch (error) {
        report(`Skipping ${path}: ${(error as Error).message}`);
      }
    };

  while (queue.length > 0 || links.length > 0) {
    const directory = (queue.pop() ?? links.shift())!;

    attempt(directory, () => {
      const real = realpathSync(directory);

      if (visited.has(real)) {
        // Only a link can lead back to a folder.
        report(`Skipping ${directory}: a link to ${real}, already read.`);

        return;
      }

      visited.add(real);

      readdirSync(directory).forEach((name) => {
        const path = join(directory, name);

        if (directory === source && !/^(art|civ3ptw|conquests)$/i.test(name)) {
          return;
        }

        attempt(path, () => {
          const link = lstatSync(path).isSymbolicLink(),
            stats: Stats = statSync(path);

          if (stats.isDirectory()) {
            (link ? links : queue).push(path);
          } else if (stats.isFile()) {
            files.push(relative(source, path));
          }
        });
      });
    });

    if (files.length > MAXIMUM) {
      throw new Error(`${source} has too many files to be the game.`);
    }
  }

  // So that the order doesn't depend on the disk's.
  return files.sort();
};

export default listFiles;
