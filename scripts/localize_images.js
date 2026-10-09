const fs = require("fs");
const path = require("path");

const MODULES_DIR = path.join(__dirname, "..", "Training Modules");
const OUTPUT_DIR = path.join(__dirname, "..", "public", "images", "modules");

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

function getFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    const full = path.join(dir, file);
    const stat = fs.statSync(full);
    if (stat && stat.isDirectory()) {
      results = results.concat(getFiles(full));
    } else if (file.endsWith(".md")) {
      results.push(full);
    }
  });
  return results;
}

async function fetchWithRetry(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }

      const buffer = Buffer.from(await res.arrayBuffer());
      return buffer;
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

async function run() {
  console.log("=== STEP 1: Scanning Markdown Files ===");
  const mdFiles = getFiles(MODULES_DIR);
  console.log(`Found ${mdFiles.length} markdown training files.`);

  const urlToLocal = new Map();
  let base64Count = 0;

  for (const file of mdFiles) {
    const content = fs.readFileSync(file, "utf8");

    // Match Zendesk attachments
    const zdRegex = /https:\/\/help\.redpointhq\.com\/hc\/article_attachments\/(\d+)/g;
    let match;
    while ((match = zdRegex.exec(content)) !== null) {
      const fullUrl = match[0];
      const attId = match[1];
      const localFilename = `att-${attId}.png`;
      urlToLocal.set(fullUrl, {
        url: fullUrl,
        filename: localFilename,
        localPath: `/images/modules/${localFilename}`,
      });
    }

    // Match Google usercontent
    const gRegex = /https:\/\/lh7-rt\.googleusercontent\.com[^\s\)]+/g;
    while ((match = gRegex.exec(content)) !== null) {
      const fullUrl = match[0];
      const localFilename = `manual-cc-entry-pos.png`;
      urlToLocal.set(fullUrl, {
        url: fullUrl,
        filename: localFilename,
        localPath: `/images/modules/${localFilename}`,
      });
    }

    // Match Base64 image in WisePOS E
    if (content.includes("data:image/png;base64,")) {
      const b64Match = content.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);
      if (b64Match) {
        const localFilename = `wisepos-reader-pairing.png`;
        const filePath = path.join(OUTPUT_DIR, localFilename);
        const b64Data = b64Match[1];
        fs.writeFileSync(filePath, Buffer.from(b64Data, "base64"));
        console.log(`Extracted base64 image -> ${localFilename} (${(fs.statSync(filePath).size / 1024).toFixed(1)} KB)`);
        base64Count++;
      }
    }
  }

  console.log(`Found ${urlToLocal.size} unique remote image URLs to download.`);

  console.log("\n=== STEP 2: Downloading & Localizing Images ===");
  const downloadItems = Array.from(urlToLocal.values());
  let downloaded = 0;
  let skipped = 0;
  let failed = 0;

  const poolSize = 8;
  for (let i = 0; i < downloadItems.length; i += poolSize) {
    const batch = downloadItems.slice(i, i + poolSize);
    await Promise.all(
      batch.map(async (item) => {
        const destFile = path.join(OUTPUT_DIR, item.filename);
        if (fs.existsSync(destFile) && fs.statSync(destFile).size > 0) {
          skipped++;
          return;
        }

        try {
          const buf = await fetchWithRetry(item.url);
          fs.writeFileSync(destFile, buf);
          downloaded++;
          process.stdout.write(`\rDownloaded: ${downloaded} | Skipped: ${skipped} | Failed: ${failed}`);
        } catch (err) {
          failed++;
          console.error(`\nFailed to download ${item.url}:`, err.message);
        }
      })
    );
  }

  console.log(`\nDownload summary: ${downloaded} downloaded, ${skipped} already existing, ${failed} failed.`);

  console.log("\n=== STEP 3: Updating Markdown Links ===");
  let updatedFiles = 0;
  let totalReplacements = 0;

  for (const file of mdFiles) {
    let content = fs.readFileSync(file, "utf8");
    let changed = false;

    // Replace Zendesk and Google URLs
    for (const [url, item] of urlToLocal.entries()) {
      if (content.includes(url)) {
        content = content.replaceAll(url, item.localPath);
        changed = true;
        totalReplacements++;
      }
    }

    // Replace Base64 string with local path
    if (content.includes("data:image/png;base64,")) {
      content = content.replace(/!\[([^\]]*)\]\(data:image\/png;base64,[^\)]+\)/g, (match, alt) => {
        return `![${alt}](/images/modules/wisepos-reader-pairing.png)`;
      });
      changed = true;
      totalReplacements++;
    }

    if (changed) {
      fs.writeFileSync(file, content, "utf8");
      updatedFiles++;
    }
  }

  console.log(`Updated ${updatedFiles} markdown files with ${totalReplacements} localized image paths.`);

  console.log("\n=== STEP 4: Verification Check ===");
  const savedImages = fs.readdirSync(OUTPUT_DIR);
  let totalSize = 0;
  let emptyCount = 0;
  for (const img of savedImages) {
    const sz = fs.statSync(path.join(OUTPUT_DIR, img)).size;
    totalSize += sz;
    if (sz === 0) emptyCount++;
  }
  console.log(`Total localized images on disk: ${savedImages.length}`);
  console.log(`Total disk footprint: ${(totalSize / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Corrupt / 0-byte images: ${emptyCount}`);

  if (emptyCount === 0 && failed === 0) {
    console.log("\nSUCCESS: All images successfully localized and linked!");
  } else {
    console.warn(`\nWARNING: ${failed} downloads failed, ${emptyCount} empty files.`);
  }
}

run().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
