import { getDatabase } from "../connection";
import type { GoalRecord, HabitLogRecord, HabitRecord, MilestoneRecord, ProjectRecord, TaskRecord } from "../types";

const now = () => new Date().toLocaleString();
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const localDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

/** SQLite-backed writes for the core task and habit actions. */
export const workflowRepository = {
  async createTask(title: string, priority = "medium", dueDate: string | null = null, projectId: string | null = null, reminderAt: string | null = null): Promise<void> {
    const database = await getDatabase();
    const stamp = now();
    await database.runAsync(
      "INSERT INTO tasks (id,title,notes,priority,status,dueDate,reminderAt,projectId,completedAt,createdAt,updatedAt) VALUES (?,?, '', ?, 'open', ?, ?, ?, NULL, ?, ?)",
      newId(), title.trim(), priority, dueDate, reminderAt, projectId, stamp, stamp
    );
  },
  async updateTask(id: string, values: { title: string; priority: string; dueDate: string | null; reminderAt: string | null; projectId: string | null }): Promise<void> {
    await (await getDatabase()).runAsync("UPDATE tasks SET title=?,priority=?,dueDate=?,reminderAt=?,projectId=?,updatedAt=? WHERE id=?", values.title.trim(), values.priority, values.dueDate, values.reminderAt, values.projectId, now(), id);
  },
  async deleteTask(id: string): Promise<void> { await (await getDatabase()).runAsync("DELETE FROM tasks WHERE id=?",id); },
  async setTaskDone(id: string, done: boolean): Promise<void> {
    const database = await getDatabase();
    const stamp = now();
    await database.withExclusiveTransactionAsync(async (tx) => {
      const task = await tx.getFirstAsync<TaskRecord>("SELECT * FROM tasks WHERE id = ?", id);
      if (!task || (task.status === "done") === done) return;
      if (done) {
        const xp = 10 + (["high", "urgent"].includes(task.priority.toLowerCase()) ? 5 : 0);
        await tx.runAsync("UPDATE tasks SET status='done', completedAt=?, updatedAt=? WHERE id=?", stamp, stamp, id);
        const event = await tx.runAsync("INSERT OR IGNORE INTO xp_events (id,type,refId,amount,label,date,createdAt) VALUES (?,?,?,?,?,?,?)", newId(), "task_completed", id, xp, task.title, localDate(), stamp);
        if(event.changes) await tx.runAsync("UPDATE profile SET xp=xp+? WHERE id=1", xp);
      } else {
        await tx.runAsync("UPDATE tasks SET status='open', completedAt=NULL, updatedAt=? WHERE id=?", stamp, id);
      }
    });
  },

  // Habit data and check-ins are read and written separately to keep streak queries idempotent.
  async listHabits(): Promise<HabitRecord[]> {
    return (await getDatabase()).getAllAsync<HabitRecord>("SELECT * FROM habits WHERE archived=0 ORDER BY createdAt");
  },
  async listHabitLogs(date: string): Promise<HabitLogRecord[]> {
    return (await getDatabase()).getAllAsync<HabitLogRecord>("SELECT habitId,date,createdAt FROM habit_logs WHERE date=?", date);
  },
  async listHabitLogsBetween(startDate: string, endDate: string): Promise<HabitLogRecord[]> {
    return (await getDatabase()).getAllAsync<HabitLogRecord>("SELECT habitId,date,createdAt FROM habit_logs WHERE date BETWEEN ? AND ? ORDER BY date", startDate, endDate);
  },
  async listAllHabitLogs(): Promise<HabitLogRecord[]> {
    return (await getDatabase()).getAllAsync<HabitLogRecord>("SELECT habitId,date,createdAt FROM habit_logs ORDER BY date");
  },
  async createHabit(values: { name: string; description: string; icon: string; daysOfWeek: number[]; reminderTime: string | null }): Promise<void> {
    const stamp=now(); await (await getDatabase()).runAsync("INSERT INTO habits (id,name,description,color,icon,daysOfWeek,reminderTime,archived,createdAt,updatedAt) VALUES (?,?,?,'#FFA500',?,?,?,0,?,?)", newId(), values.name.trim(), values.description.trim(), values.icon.trim() || "✓", JSON.stringify(values.daysOfWeek), values.reminderTime, stamp, stamp);
  },
  async updateHabit(id:string,values:{name:string;description:string;icon:string;daysOfWeek:number[];reminderTime:string|null}):Promise<void>{await(await getDatabase()).runAsync("UPDATE habits SET name=?,description=?,icon=?,daysOfWeek=?,reminderTime=?,updatedAt=? WHERE id=?",values.name.trim(),values.description.trim(),values.icon.trim()||"✓",JSON.stringify(values.daysOfWeek),values.reminderTime,now(),id);},
  async archiveHabit(id: string): Promise<void> { await (await getDatabase()).runAsync("UPDATE habits SET archived=1,updatedAt=? WHERE id=?", now(), id); },
  async checkHabit(habitId: string, checked: boolean): Promise<void> {
    const database = await getDatabase(); const date = localDate(); const stamp = now();
    await database.withExclusiveTransactionAsync(async (tx) => {
      if (checked) {
        const result = await tx.runAsync("INSERT OR IGNORE INTO habit_logs (habitId,date,createdAt) VALUES (?,?,?)", habitId, date, stamp);
        if (result.changes) {
          const event=await tx.runAsync("INSERT OR IGNORE INTO xp_events (id,type,refId,amount,label,date,createdAt) VALUES (?,?,?,?,?,?,?)", newId(), "habit_check_in", `${habitId}:${date}`, 5, "Habit check-in", date, stamp);
          if(event.changes) await tx.runAsync("UPDATE profile SET xp=xp+5 WHERE id=1");
        }
      } else {
        await tx.runAsync("DELETE FROM habit_logs WHERE habitId=? AND date=?", habitId, date);
      }
    });
  },

  // Project and goal updates preserve their SQLite relationship cleanup rules.
  async createProject(name: string, description = ""): Promise<void> {
    const stamp=now(); await (await getDatabase()).runAsync("INSERT INTO projects (id,name,description,color,status,createdAt,updatedAt) VALUES (?,?,?,'#FFA500','active',?,?)", newId(), name.trim(), description.trim(), stamp, stamp);
  },
  async updateProject(id:string,name:string,description:string):Promise<void>{await(await getDatabase()).runAsync("UPDATE projects SET name=?,description=?,updatedAt=? WHERE id=?",name.trim(),description.trim(),now(),id);},
  async deleteProject(id:string):Promise<void>{const db=await getDatabase();await db.withExclusiveTransactionAsync(async(tx)=>{await tx.runAsync("UPDATE tasks SET projectId=NULL WHERE projectId=?",id);await tx.runAsync("UPDATE goals SET projectId=NULL WHERE projectId=?",id);await tx.runAsync("DELETE FROM projects WHERE id=?",id);});},
  async setProjectStatus(id: string, status: "active" | "completed"): Promise<void> { await (await getDatabase()).runAsync("UPDATE projects SET status=?,updatedAt=? WHERE id=?", status, now(), id); },
  async createGoal(values: { title: string; description: string; targetDate: string | null; projectId: string | null }): Promise<void> {
    const stamp=now(); await (await getDatabase()).runAsync("INSERT INTO goals (id,title,description,targetDate,status,projectId,completedAt,createdAt,updatedAt) VALUES (?,?,?,?,'active',?,NULL,?,?)", newId(), values.title.trim(), values.description.trim(), values.targetDate, values.projectId, stamp, stamp);
  },
  async updateGoal(id:string,values:{title:string;description:string;targetDate:string|null;projectId:string|null}):Promise<void>{await(await getDatabase()).runAsync("UPDATE goals SET title=?,description=?,targetDate=?,projectId=?,updatedAt=? WHERE id=?",values.title.trim(),values.description.trim(),values.targetDate,values.projectId,now(),id);},
  async deleteGoal(id:string):Promise<void>{const db=await getDatabase();await db.withExclusiveTransactionAsync(async(tx)=>{await tx.runAsync("DELETE FROM milestones WHERE goalId=?",id);await tx.runAsync("DELETE FROM goals WHERE id=?",id);});},
  async addMilestone(goalId: string, title: string): Promise<void> {
    const database=await getDatabase(); const position=await database.getFirstAsync<{next:number}>("SELECT COALESCE(MAX(position),-1)+1 AS next FROM milestones WHERE goalId=?",goalId);
    await database.runAsync("INSERT INTO milestones (id,goalId,title,done,completedAt,position) VALUES (?,?,?,0,NULL,?)",newId(),goalId,title.trim(),position?.next??0);
  },
  async moveMilestone(id:string,direction:-1|1):Promise<void>{const db=await getDatabase();await db.withExclusiveTransactionAsync(async(tx)=>{const item=await tx.getFirstAsync<MilestoneRecord>("SELECT * FROM milestones WHERE id=?",id);if(!item)return;const rows=await tx.getAllAsync<MilestoneRecord>("SELECT * FROM milestones WHERE goalId=? ORDER BY position",item.goalId);const index=rows.findIndex(x=>x.id===id);const other=rows[index+direction];if(!other)return;await tx.runAsync("UPDATE milestones SET position=? WHERE id=?",other.position,item.id);await tx.runAsync("UPDATE milestones SET position=? WHERE id=?",item.position,other.id);});},
  async setMilestoneDone(milestone: MilestoneRecord, done: boolean): Promise<void> {
    const database=await getDatabase(); const stamp=now();
    await database.withExclusiveTransactionAsync(async(tx)=>{
      const current=await tx.getFirstAsync<MilestoneRecord>("SELECT * FROM milestones WHERE id=?",milestone.id); if(!current || Boolean(current.done)===done)return;
      await tx.runAsync("UPDATE milestones SET done=?,completedAt=? WHERE id=?",done?1:0,done?stamp:null,milestone.id);
      const refId=milestone.id;
      if(done){const event=await tx.runAsync("INSERT OR IGNORE INTO xp_events (id,type,refId,amount,label,date,createdAt) VALUES (?,?,?,?,?,?,?)",newId(),"milestone",refId,20,milestone.title,localDate(),stamp);if(event.changes)await tx.runAsync("UPDATE profile SET xp=xp+20 WHERE id=1");}
    });
  },
  async setGoalDone(id: string, done: boolean, title: string): Promise<void> {
    const database=await getDatabase();const stamp=now();await database.withExclusiveTransactionAsync(async(tx)=>{
      const goal=await tx.getFirstAsync<GoalRecord>("SELECT * FROM goals WHERE id=?",id);if(!goal || (goal.status==="done")===done)return;
      await tx.runAsync("UPDATE goals SET status=?,completedAt=?,updatedAt=? WHERE id=?",done?"done":"active",done?stamp:null,stamp,id);
      if(done){const event=await tx.runAsync("INSERT OR IGNORE INTO xp_events (id,type,refId,amount,label,date,createdAt) VALUES (?,?,?,?,?,?,?)",newId(),"goal",id,50,title,localDate(),stamp);if(event.changes)await tx.runAsync("UPDATE profile SET xp=xp+50 WHERE id=1");}
    });
  },
  async clearAllData(): Promise<void> {
    const database = await getDatabase();
    await database.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync("DELETE FROM xp_events");
      await tx.runAsync("DELETE FROM milestones");
      await tx.runAsync("DELETE FROM habit_logs");
      await tx.runAsync("DELETE FROM tasks");
      await tx.runAsync("DELETE FROM habits");
      await tx.runAsync("DELETE FROM goals");
      await tx.runAsync("DELETE FROM projects");
      await tx.runAsync("UPDATE profile SET name='', xp=0, level=1 WHERE id=1");
      await tx.runAsync("DELETE FROM storage");
    });
  }
};

export { localDate as getLocalDateKey };
