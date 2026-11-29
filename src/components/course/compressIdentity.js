import { IDENTITY_FILE_LIMIT } from "@/lib/course.mjs";

const encodings = [[1700, .85], [1450, .76], [1200, .69], [1000, .61], [820, .54], [650, .48], [520, .42]];

function canvasFor(width, height, longEdge) {
    const scale = Math.min(1, longEdge / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d", { alpha: false });
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    return { canvas, context };
}

function jpeg(canvas, quality) {
    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("The image could not be compressed.")), "image/jpeg", quality);
    });
}

async function compressPhoto(file) {
    const picture = await createImageBitmap(file);
    try {
        for (const [edge, quality] of encodings) {
            const { canvas, context } = canvasFor(picture.width, picture.height, edge);
            context.drawImage(picture, 0, 0, canvas.width, canvas.height);
            const blob = await jpeg(canvas, quality);
            if (blob.size < IDENTITY_FILE_LIMIT) return blob;
        }
        return null;
    } finally {
        picture.close();
    }
}

async function compressPdf(file) {
    const [renderer, { PDFDocument }] = await Promise.all([import("pdfjs-dist/legacy/build/pdf.mjs"), import("pdf-lib")]);
    renderer.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
    const task = renderer.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false, enableXfa: false, useSystemFonts: true });
    try {
        const source = await task.promise;
        if (!source.numPages || source.numPages > 12) throw new Error("Use a PDF with at most 12 pages or choose a clear photo of the ID.");
        for (const [edge, quality] of encodings) {
            const output = await PDFDocument.create();
            for (let i = 1; i <= source.numPages; i++) {
                const page = await source.getPage(i);
                const original = page.getViewport({ scale: 1 });
                const { canvas, context } = canvasFor(original.width * 3, original.height * 3, edge);
                const viewport = page.getViewport({ scale: canvas.width / original.width });
                await page.render({ canvas, canvasContext: context, viewport }).promise;
                const photo = await output.embedJpg(await (await jpeg(canvas, quality)).arrayBuffer());
                const sheet = output.addPage([original.width, original.height]);
                sheet.drawImage(photo, { x: 0, y: 0, width: original.width, height: original.height });
                page.cleanup();
            }
            const bytes = await output.save();
            if (bytes.length < IDENTITY_FILE_LIMIT) return new Blob([bytes], { type: "application/pdf" });
        }
        return null;
    } finally {
        await task.destroy();
    }
}

export async function compressIdentity(file) {
    if (!file?.size || file.size > 30_000_000) throw new Error("Choose a PDF or photo up to 30 MB to compress.");
    const isPdf = file.type === "application/pdf" || (!file.type && /\.pdf$/i.test(file.name));
    if (!isPdf && !/\.(jpe?g|png|webp)$/i.test(file.name) && !/^image\/(jpeg|png|webp)$/.test(file.type)) {
        throw new Error("Choose a PDF, JPEG, PNG, or WebP file.");
    }
    let blob;
    try {
        blob = await (isPdf ? compressPdf(file) : compressPhoto(file));
    } catch (error) {
        if (error.name === "PasswordException") throw new Error("Choose a PDF that opens without a password.");
        if (error.message?.includes("at most 12 pages")) throw error;
        throw new Error("This file could not be read. Try a clear photo or a standard PDF.");
    }
    if (!blob) throw new Error("This document could not be compressed below 500 KB. Try a clear photo of the ID.");
    return blob;
}
