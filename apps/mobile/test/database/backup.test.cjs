const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const ts = require("typescript");

require.extensions[".ts"] = (loadedModule, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  loadedModule._compile(compiled, filename);
};

const { validateBackup, parseBackupJson, getBackupCounts } = require("../../src/database/backup/validation.ts");
const { restoreBackup } = require("../../src/database/backup/restore.ts");

function makeBackup() {
  const timestamp = "11/30/2026 19:24:26";
  return {
    format: "hyper-track-backup",
    version: 1,
    exportedAt: timestamp,
    data: {
      profile: [{ id: 1, name: "Sample", xp: 35, level: 2, createdAt: timestamp }],
      projects: [{ id: "project-1", name: "Project", description: "", color: "#F59E0B", status: "active", createdAt: timestamp, updatedAt: timestamp }],
      tasks: [{ id: "task-1", title: "Task", notes: "", priority: "urgent", status: "done", dueDate: null, reminderAt: null, projectId: "project-1", completedAt: timestamp, createdAt: timestamp, updatedAt: timestamp }],
      habits: [{ id: "habit-1", name: "Habit", description: "", color: "#F59E0B", icon: "📚", daysOfWeek: "[1,2,3,4,5]", reminderTime: null, archived: 0, createdAt: timestamp, updatedAt: timestamp }],
      habit_logs: [{ habitId: "habit-1", date: "2026-12-01", createdAt: timestamp }],
      goals: [{ id: "goal-1", title: "Goal", description: "", targetDate: null, status: "active", projectId: "project-1", completedAt: null, createdAt: timestamp, updatedAt: timestamp }],
      milestones: [{ id: "milestone-1", goalId: "goal-1", title: "Milestone", done: 1, completedAt: timestamp, position: 0 }],
      xp_events: [
        { id: "xp-task", type: "task_completed", refId: "task-1", amount: 10, label: "Completed task", date: "2026-12-01", createdAt: timestamp },
        { id: "xp-habit", type: "habit_check_in", refId: "habit-1", amount: 5, label: "Habit check-in", date: "2026-12-01", createdAt: timestamp }
      ]
    }
  };
}

function cloneTables(tables) {
  return new Map([...tables.entries()].map(([table, rows]) => [table, structuredClone(rows)]));
}

class FakeDatabase {
  constructor(tables, failInsertFor = null) {
    this.tables = tables;
    this.failInsertFor = failInsertFor;
    this.transactionCount = 0;
  }

  async execAsync(sql) {
    for (const statement of sql.split(";")) {
      const match = /DELETE\s+FROM\s+(\w+)/i.exec(statement);
      if (match) this.tables.set(match[1], []);
    }
  }

  async runAsync(sql, ...values) {
    const match = /INSERT\s+INTO\s+(\w+)\s*\(([^)]+)\)/i.exec(sql);
    assert.ok(match, "restore uses a parameterized INSERT statement");
    const table = match[1];
    if (this.failInsertFor === table) throw new Error("Injected write failure");
    const columns = match[2].split(",").map((column) => column.trim());
    const rows = this.tables.get(table) ?? [];
    rows.push(Object.fromEntries(columns.map((column, index) => [column, values[index]])));
    this.tables.set(table, rows);
  }

  async getFirstAsync(sql) {
    const match = /COUNT\(\*\)\s+AS\s+count\s+FROM\s+(\w+)/i.exec(sql);
    assert.ok(match, "restore verifies a table row count");
    return { count: (this.tables.get(match[1]) ?? []).length };
  }

  async withExclusiveTransactionAsync(callback) {
    this.transactionCount += 1;
    const transaction = new FakeDatabase(cloneTables(this.tables), this.failInsertFor);
    await callback(transaction);
    this.tables = transaction.tables;
  }
}

test("validates and round-trips every version-1 table, including historical records", () => {
  const source = makeBackup();
  const parsed = parseBackupJson(JSON.stringify(source));
  assert.deepEqual(getBackupCounts(parsed), {
    profile: 1, projects: 1, tasks: 1, habits: 1, habit_logs: 1,
    goals: 1, milestones: 1, xp_events: 2
  });
  assert.equal(parsed.data.xp_events[0].refId, "task-1");
  assert.equal(parsed.data.habit_logs[0].date, "2026-12-01");
  assert.equal(parsed.exportedAt, source.exportedAt);
});

test("rejects unsupported versions, duplicate IDs, invalid local dates, and dangling references", () => {
  const unsupported = makeBackup();
  unsupported.version = 2;
  assert.throws(() => validateBackup(unsupported), /version is unsupported/);

  const duplicate = makeBackup();
  duplicate.data.tasks.push({ ...duplicate.data.tasks[0] });
  assert.throws(() => validateBackup(duplicate), /id is duplicated/);

  const invalidDate = makeBackup();
  invalidDate.data.habit_logs[0].date = "2026-02-30";
  assert.throws(() => validateBackup(invalidDate), /valid calendar date/);

  const dangling = makeBackup();
  dangling.data.milestones[0].goalId = "missing-goal";
  assert.throws(() => validateBackup(dangling), /does not refer to a goal/);
});

test("restores all tables atomically and keeps local preferences outside the backup", async () => {
  const current = new Map([
    ["profile", [{ id: 1, name: "Before", xp: 0, level: 1 }]],
    ["projects", []], ["tasks", []], ["habits", []], ["habit_logs", []],
    ["goals", []], ["milestones", []], ["xp_events", []], ["storage", [{ key: "theme", value: "dark" }]]
  ]);
  const database = new FakeDatabase(current);
  await restoreBackup(database, makeBackup());
  assert.equal(database.transactionCount, 1);
  assert.equal(database.tables.get("tasks").length, 1);
  assert.equal(database.tables.get("xp_events").length, 2);
  assert.deepEqual(database.tables.get("storage"), [{ key: "theme", value: "dark" }]);
});

test("a failed transactional write leaves existing records unchanged", async () => {
  const current = new Map([
    ["profile", [{ id: 1, name: "Before", xp: 12, level: 1 }]],
    ["projects", [{ id: "old-project" }]], ["tasks", [{ id: "old-task" }]],
    ["habits", []], ["habit_logs", []], ["goals", []], ["milestones", []], ["xp_events", []], ["storage", []]
  ]);
  const database = new FakeDatabase(current, "tasks");
  const before = cloneTables(database.tables);
  await assert.rejects(() => restoreBackup(database, makeBackup()), /Injected write failure/);
  assert.deepEqual(database.tables, before);
});

test("validates malformed documents before opening a transaction", async () => {
  const database = new FakeDatabase(new Map([["profile", [{ id: 1 }]]]));
  const invalid = makeBackup();
  invalid.data.tasks[0].projectId = "missing-project";
  await assert.rejects(() => restoreBackup(database, invalid), /does not refer to a project/);
  assert.equal(database.transactionCount, 0);
  assert.equal(database.tables.get("profile")[0].id, 1);
});
