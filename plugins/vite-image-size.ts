import { readFile } from "node:fs/promises";
import type { Plugin } from "vite";

export interface ImageSize {
    width: number;
    height: number;
}

const SIZE_QUERY = /\.(png|jpe?g|webp)\?size$/;

/** Reads the pixel size from the header of a PNG, JPEG or WebP file. */
function readSize(data: Buffer): ImageSize | undefined {
    if (data.toString("latin1", 1, 4) === "PNG") {
        return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
    }

    if (data.toString("latin1", 8, 12) === "WEBP") {
        const format = data.toString("latin1", 12, 16);

        if (format === "VP8X") {
            return { width: data.readUIntLE(24, 3) + 1, height: data.readUIntLE(27, 3) + 1 };
        }

        if (format === "VP8L") {
            const bits = data.readUInt32LE(21);
            return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
        }

        return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff };
    }

    // A JPEG holds its size in the start-of-frame segment, after any metadata.
    for (let at = 2; data[0] === 0xff && at + 8 < data.length; ) {
        const marker = data[at + 1];

        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
            return { width: data.readUInt16BE(at + 7), height: data.readUInt16BE(at + 5) };
        }

        at += 2 + data.readUInt16BE(at + 2);
    }

    return undefined;
}

/**
 * Makes `import "./image.png?size"` give the image's pixel size, so that a page
 * can reserve an image's space before the image loads.
 */
export function imageSize(): Plugin {
    return {
        name: "image-size",
        enforce: "pre",
        async load(id) {
            if (!SIZE_QUERY.test(id)) return;

            const file = id.slice(0, id.lastIndexOf("?"));
            const size = readSize(await readFile(file));
            this.addWatchFile(file);

            return { code: `export default ${JSON.stringify(size ?? null)};`, moduleType: "js" };
        },
    };
}
