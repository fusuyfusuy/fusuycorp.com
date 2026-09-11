import assert from "node:assert/strict";
import { VirtualFileSystem } from "../src/utils/terminal/vfs.ts";

console.log(
  "🧪 [CRUEL TEST 3]: Running Stern Virtual File System (VFS) POSIX & Invariant Checker...",
);

const vfs = new VirtualFileSystem("en");

// 1. Path Normalization Invariants
console.log("  Testing path normalization boundary cases...");
assert.equal(
  vfs.normalizePath("/home/fusuy/../../../../etc/passwd"),
  "/etc/passwd",
);
assert.equal(vfs.normalizePath("~/../../.."), "/");
assert.equal(vfs.normalizePath("////home///fusuy///"), "/home/fusuy");
assert.equal(vfs.normalizePath("././././README.md"), "/home/fusuy/README.md");
assert.equal(vfs.normalizePath("a/b/../c/./d/../../e"), "/home/fusuy/a/e");
assert.equal(vfs.normalizePath(""), "/home/fusuy");
assert.equal(vfs.normalizePath("~"), "/home/fusuy");
assert.equal(vfs.normalizePath("~/projects"), "/home/fusuy/projects");

// 2. Directory Hierarchy and Creation Tests
console.log("  Testing deep directory trees and file collision invariants...");
assert.ok(vfs.mkdir("/home/fusuy/layer1").success, "Create layer1");
assert.ok(vfs.mkdir("/home/fusuy/layer1/layer2").success, "Create layer2");
assert.ok(
  vfs.mkdir("/home/fusuy/layer1/layer2/layer3").success,
  "Create layer3",
);
assert.ok(
  vfs.writeFile(
    "/home/fusuy/layer1/layer2/layer3/deep_file.txt",
    "deep content",
  ).success,
  "Write deep file",
);

const deepRead = vfs.readFile("/home/fusuy/layer1/layer2/layer3/deep_file.txt");
assert.equal(deepRead.content, "deep content", "Read deep nested file");

// Creating directory with existing name must fail
const dupDir = vfs.mkdir("/home/fusuy/layer1");
assert.equal(
  dupDir.success,
  false,
  "Duplicate directory creation must return error",
);

// Writing file over directory must fail
const fileOverDir = vfs.writeFile("/home/fusuy/layer1", "data");
assert.equal(
  fileOverDir.success,
  false,
  "Writing file over existing directory must fail",
);

// Creating directory over existing file must fail
const dirOverFile = vfs.mkdir("/home/fusuy/layer1/layer2/layer3/deep_file.txt");
assert.equal(
  dirOverFile.success,
  false,
  "Creating directory over existing file must fail",
);

// 3. Recursive Directory Cloning Invariant
console.log("  Testing recursive directory deep-copy isolation...");
const cpDirRes = vfs.copyNode(
  "/home/fusuy/layer1",
  "/home/fusuy/layer1_backup",
);
assert.ok(cpDirRes.success, "Recursive directory copy succeeded");

// Modify copy
vfs.writeFile(
  "/home/fusuy/layer1_backup/layer2/layer3/deep_file.txt",
  "MODIFIED IN CLONE",
);

// Verify original was unaffected
const originalCheck = vfs.readFile(
  "/home/fusuy/layer1/layer2/layer3/deep_file.txt",
);
const cloneCheck = vfs.readFile(
  "/home/fusuy/layer1_backup/layer2/layer3/deep_file.txt",
);
assert.equal(
  originalCheck.content,
  "deep content",
  "Original deep file was not mutated",
);
assert.equal(
  cloneCheck.content,
  "MODIFIED IN CLONE",
  "Clone deep file was mutated independently",
);

// 4. Root Protection Invariant
console.log("  Testing root protection against deletion...");
const rmRoot = vfs.removeNode("/");
assert.equal(rmRoot.success, false, "Deleting root / is forbidden");

const rmBin = vfs.removeNode("/bin");
assert.equal(rmBin.success, false, "Deleting /bin is forbidden");

const rmEtc = vfs.removeNode("/etc");
assert.equal(rmEtc.success, false, "Deleting /etc is forbidden");

// 5. Autocompletion Matrix
console.log("  Testing tab autocomplete prefix matcher...");
const cmds = ["ls", "cd", "cat", "less", "lang", "matrix"];

const comp1 = vfs.getCompletions("l", cmds);
assert.ok(comp1.matches.includes("ls"), "Matches ls");
assert.ok(comp1.matches.includes("less"), "Matches less");
assert.ok(comp1.matches.includes("lang"), "Matches lang");

const comp2 = vfs.getCompletions("cat who", cmds);
assert.equal(
  comp2.newInputBuffer,
  "cat whoami.txt ",
  "Autocompleted whoami.txt with trailing space",
);

const comp3 = vfs.getCompletions("cd sand", cmds);
assert.equal(
  comp3.newInputBuffer,
  "cd sandboxes/",
  "Autocompleted sandboxes directory with trailing slash",
);

// Autocomplete on non-existent path must not crash
assert.doesNotThrow(() => {
  vfs.getCompletions("cat /nonexistent/path/foo", cmds);
}, "Autocomplete on missing path does not throw");

// 6. Dynamic Bilingual Switch Invariant
console.log("  Testing dynamic language switching and content mutation...");
vfs.setLanguage("tr");
assert.equal(vfs.lang, "tr", "VFS language set to TR");
assert.ok(
  vfs.readFile("whoami.txt").content.includes("Ajan filosu operatörü"),
  "Turkish whoami rendered",
);

vfs.setLanguage("en");
assert.equal(vfs.lang, "en", "VFS language set to EN");
assert.ok(
  vfs.readFile("whoami.txt").content.includes("Agent fleet operator"),
  "English whoami rendered",
);

console.log(
  "✅ [CRUEL TEST 3 PASSED]: VFS Path Normalization, POSIX Isolation & Autocomplete 100% Verified.",
);
