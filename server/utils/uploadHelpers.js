const fs = require("fs/promises");

async function removeLocalFile(filePath) {
  if (!filePath) {
    return;
  }

  try {
    await fs.unlink(filePath);
  } catch (_error) {
    // Ignore cleanup failures for temp files.
  }
}

module.exports = {
  removeLocalFile,
};
