// Test the app's real importData implementation without browser storage or personal data.
// Run: node --test tools/check-todo-import.cjs
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const { test } = require("node:test");

const app = readFileSync(resolve(__dirname, "../projects/todo/app.js"), "utf8");
function newApp(approve = true) {
    const start = app.indexOf('    form.addEventListener("submit", handleFormSubmit);');
    assert.ok(start !== -1, "App startup marker changed");
    const source = app.slice(0, start) + "\n    renderTasks = () => {};\n    globalThis.runImport = importData;\n})();";
    const storage = new Map();
    const alerts = [];
    const confirmations = [];
    class Reader {
        addEventListener(type, handler) { this[type] = handler; }
        readAsText(file) { this.result = JSON.stringify(file); this.load(); }
    }
    const ctx = vm.createContext({
        document: { querySelector: () => null, querySelectorAll: () => [] },
        window: {
            alert: message => alerts.push(message),
            confirm: message => { confirmations.push(message); return approve; }
        },
        FileReader: Reader,
        localStorage: {
            getItem: key => storage.get(key) ?? null,
            setItem: (key, value) => storage.set(key, value)
        },
        console
    });
    vm.runInContext(source, ctx);
    return {
        import: payload => ctx.runImport(payload),
        tasks: () => JSON.parse(storage.get("todo.tasks.v1") || "[]"),
        archive: () => JSON.parse(storage.get("todo.archive.v1") || "[]"),
        alerts, confirmations
    };
}
const task = (id, text = id) => ({ id, text, createdAt: 1760000000000, completed: false });
const ids = records => records.map(record => record.id);

test("duplicate IDs in one backup are imported only once, first record wins", () => {
    const app = newApp();
    app.import({ tasks: [task("a","first"),task("a","duplicate"),task("b")] });
    assert.deepEqual(ids(app.tasks()), ["a","b"]);
    assert.equal(app.tasks()[0].text,"first");
    assert.match(app.confirmations[0], /タスク 2 件/);
});
test("archive and live tasks share IDs, including duplicates inside archive", () => {
    const app = newApp();
    app.import({tasks:[task("a")],archive:[task("a"),task("b"),task("b"),task("c")]});
    assert.deepEqual(ids(app.tasks()),["a"]);
    assert.deepEqual(ids(app.archive()),["b","c"]);
});
test("existing records are preserved and importing again adds nothing", () => {
    const app = newApp();
    app.import([task("old","keep")]);
    app.import({tasks:[task("old","overwrite"),task("new")],archive:[task("old"),task("new")]});
    app.import({tasks:[task("old"),task("new")]});
    assert.deepEqual(ids(app.tasks()),["old","new"]);
    assert.equal(app.tasks()[0].text,"keep");
    assert.deepEqual(app.archive(),[]);
    assert.equal(app.confirmations.length,2);
    assert.match(app.alerts.at(-1), /すべて取り込み済み/);
});
test("declining import leaves stored tasks and archive unchanged", () => {
    const app = newApp(false);
    app.import({tasks:[task("a")],archive:[task("b")]});
    assert.deepEqual(app.tasks(),[]);
    assert.deepEqual(app.archive(),[]);
});
