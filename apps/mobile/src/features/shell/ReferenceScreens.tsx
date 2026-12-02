import { useCallback, useState } from "react";
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { ActionButton } from "../../components/ActionButton";
import { AppIcon, type IconName } from "../../components/AppIcon";
import { AppShell } from "../../components/AppShell";
import { AppText } from "../../components/AppText";
import { EmptyState } from "../../components/EmptyState";
import { Panel } from "../../components/Panel";
import { ProgressBar } from "../../components/ProgressBar";
import { SectionHeading } from "../../components/SectionHeading";
import { useAppColors, useAppTheme } from "../../theme/ThemeProvider";
import { radius, spacing } from "../../theme/tokens";
import { chooseBackupFile, exportBackupFile, restoreSelectedBackup } from "../../database/backup/fileTransfer";
import { getBackupCounts } from "../../database/backup/validation";
import { getProfile, updateProfileName } from "../../database/repositories/profileRepository";
import { goalRepository, getTaskCountsByProject, projectRepository, taskRepository, xpEventRepository } from "../../database/repositories/domainRepositories";
import { getLocalDateKey, workflowRepository } from "../../database/repositories/workflowRepository";
import type { TaskRecord } from "../../database/types";
import { getHabitStreak, localDayKey } from "../workflows/habitMetrics";
import { areRemindersEnabled, cancelAllAppReminders, getReminderPermission, setRemindersEnabled, syncReminders } from "../reminders/reminderService";
import { isValidReminderTime } from "../reminders/reminderRules";

const go = (router: ReturnType<typeof useRouter>, path: string) => router.push(path as never);
const localDateLabel = () => new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(new Date()).toUpperCase();

export function TodayScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const [profile, setProfile] = useState<{name:string;xp:number;level:number}|null>(null);
  const [todayTasks, setTodayTasks] = useState<TaskRecord[]>([]);
  const [todayHabits, setTodayHabits] = useState<Awaited<ReturnType<typeof workflowRepository.listHabits>>>([]);
  const [checkedHabits, setCheckedHabits] = useState<Set<string>>(new Set());
  const refresh = useCallback(async () => { const [p, allTasks, habits, logs] = await Promise.all([getProfile(),taskRepository.listAll(),workflowRepository.listHabits(),workflowRepository.listHabitLogs(getLocalDateKey())]); setProfile(p); const key=getLocalDateKey(); setTodayTasks(allTasks.filter((t)=>t.dueDate===key)); setTodayHabits(habits); setCheckedHabits(new Set(logs.map((l)=>l.habitId))); },[]);
  useFocusEffect(useCallback(()=>{void refresh().catch(()=>Alert.alert("Could not load today", "Your local productivity data could not be read."));},[refresh]));
  const hour = new Date().getHours();
  const greeting = hour < 5 || hour >= 21 ? "Good night" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const plannedHabits=todayHabits.filter((h)=>{try{return (JSON.parse(h.daysOfWeek) as number[]).includes(new Date().getDay());}catch{return false;}});
  const taskDone=todayTasks.filter((t)=>t.status==="done").length; const planned=todayTasks.length+plannedHabits.length; const complete=taskDone+checkedHabits.size; const dailyPercent=planned?Math.round((complete/planned)*100):0;
  return <AppShell activeTab="today" eyebrow={localDateLabel()} title={`${greeting}${profile?.name?.trim()?`, ${profile.name.trim().split(" ")[0]}`:""}`} trailing={<View style={[styles.streakBadge, { backgroundColor: colors.surfaceEmphasis }]}><AppIcon name="habits" color={colors.accent} size={18} /><AppText color={colors.accent} weight="700">{complete}</AppText></View>} floatingAction={()=>go(router,"/(tabs)/tasks")}>
    <Panel style={[styles.focusPanel, { backgroundColor: colors.surfaceEmphasis, borderColor: colors.focusBorder }]}>
      <AppText variant="label" color={colors.accent}>TODAY’S FOCUS</AppText>
      <View style={styles.focusTop}>
        <View style={[styles.todayRing, { borderColor: colors.selected }]}><AppText variant="sectionTitle">{dailyPercent}%</AppText><AppText variant="label" muted>of today</AppText></View>
        <View style={styles.focusCopy}>
          <AppText variant="sectionTitle">Level {profile?.level ?? 1}</AppText>
          <AppText variant="secondary" muted>{profile?.xp ?? 0} total EXP</AppText>
          <AppText variant="label" muted>Level progress details unavailable</AppText>
        </View>
      </View>
      <View style={styles.metricRow}>{[[`${taskDone}/${todayTasks.length}`, "Tasks done"], [`${checkedHabits.size}/${plannedHabits.length}`, "Habits checked"], [String(profile?.xp ?? 0), "Total EXP"]].map(([value,label]) => <View key={label} style={styles.metric}><AppText variant="metric">{value}</AppText><AppText variant="label" muted>{label}</AppText></View>)}</View>
    </Panel>
    <SectionHeading title="CHECK IN" detail="Habits ›" />
    {plannedHabits.length ? <Panel>{plannedHabits.map((habit)=><Pressable key={habit.id} accessibilityRole="button" accessibilityLabel={`${checkedHabits.has(habit.id)?"Undo":"Check in"} ${habit.name}`} onPress={async()=>{await workflowRepository.checkHabit(habit.id,!checkedHabits.has(habit.id));await refresh();}} style={styles.menuRow}><AppText style={{flex:1}}>{habit.icon}　{habit.name}</AppText><AppIcon name="check" color={checkedHabits.has(habit.id)?colors.success:colors.textMuted} /></Pressable>)}</Panel> : <Panel><EmptyState title={todayHabits.length?"No habits scheduled today":"No habits yet"} detail="Scheduled habits will appear here." /></Panel>}
    <Panel>
      <MenuRow icon="chart" title="This week" detail="Tasks, habit rate and XP" onPress={() => go(router, "/analytics")} />
      <MenuRow icon="trophy" title="Achievements" detail="EXP, levels, streaks, badges" onPress={() => go(router, "/progress")} />
    </Panel>
  </AppShell>;
}

const filters: Array<{ label: string; icon: IconName }> = [
  { label: "All", icon: "more" },
  { label: "Today", icon: "today" },
  { label: "High priority", icon: "goal" },
  { label: "Backlog", icon: "folder" }
];
const startOfWeek = (value: Date) => {
  const date = new Date(value);
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date;
};
const getWeekDates = (value: Date) => Array.from({ length: 7 }, (_, index) => {
  const date = startOfWeek(value);
  date.setDate(date.getDate() + index);
  return date;
});
const getMonthDates = (value: Date) => {
  const firstDay = new Date(value.getFullYear(), value.getMonth(), 1, 12);
  const firstVisible = startOfWeek(firstDay);
  const leadingDays = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(value.getFullYear(), value.getMonth() + 1, 0).getDate();
  const visibleDays = Math.ceil((leadingDays + daysInMonth) / 7) * 7;
  return Array.from({ length: visibleDays }, (_, index) => {
    const date = new Date(firstVisible);
    date.setDate(firstVisible.getDate() + index);
    return date;
  });
};
const sameDay = (left: Date, right: Date) => left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate();
const formatShortDate = (date: Date) => new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);

export function TasksScreen() {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [reminderTime, setReminderTime] = useState("");
  const [projectId, setProjectId] = useState<string | null>(null);
  const [projects, setProjects] = useState<Awaited<ReturnType<typeof projectRepository.listAll>>>([]);
  const [editing, setEditing] = useState<TaskRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const router = useRouter(); const colors = useAppColors();
  const refresh = useCallback(() => taskRepository.listAll().then(setTasks).catch(() => Alert.alert("Could not load tasks", "Your local task data could not be read.")),[]);
  useFocusEffect(useCallback(() => { void refresh(); void projectRepository.listAll().then(setProjects).catch(()=>undefined); },[refresh]));
  const openTasks = tasks.filter((task) => task.status !== "done");
  const visible = openTasks.filter((task) => {
    const matchesQuery = task.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
    const today = new Date(); const localKey = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
    if (filter === "Today") return matchesQuery && task.dueDate === localKey;
    if (filter === "High priority") return matchesQuery && ["high", "urgent"].includes(task.priority.toLowerCase());
    if (filter === "Backlog") return matchesQuery && !task.dueDate;
    return matchesQuery;
  });
  const createTask = async () => {
    if (!title.trim() || saving) return;
    if (dueDate.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())) { Alert.alert("Check due date", "Use YYYY-MM-DD."); return; }
    if (reminderTime.trim() && (!dueDate.trim() || !isValidReminderTime(reminderTime.trim()))) { Alert.alert("Check reminder", "Add a due date and use a 24-hour time such as 08:30."); return; }
    const due = dueDate.trim() || null;
    const reminderAt = due && reminderTime.trim() ? `${due}T${reminderTime.trim()}:00` : null;
    setSaving(true);
    try { if(editing) await workflowRepository.updateTask(editing.id,{title,priority,dueDate:due,reminderAt,projectId}); else await workflowRepository.createTask(title,priority,due,projectId,reminderAt); await syncReminders(); setTitle(""); setDueDate(""); setReminderTime(""); setPriority("medium"); setProjectId(null); setEditing(null); setCreating(false); await refresh(); }
    catch { Alert.alert("Could not save task", "Please try again. Your existing data is unchanged."); }
    finally { setSaving(false); }
  };
  const complete = async (task: TaskRecord) => {
    try { await workflowRepository.setTaskDone(task.id, true); await syncReminders(); await refresh(); }
    catch { Alert.alert("Could not complete task", "Please try again."); }
  };
  return <AppShell activeTab="tasks" eyebrow={`${openTasks.length} OPEN`} title="Tasks" trailing={<Pressable accessibilityRole="button" accessibilityLabel="Calendar" onPress={() => go(router, "/(tabs)/calendar")}><AppIcon name="calendar" size={28} /></Pressable>} floatingAction={() => {setEditing(null);setTitle("");setDueDate("");setReminderTime("");setPriority("medium");setProjectId(null);setCreating(true);}}>
    <View style={[styles.searchWrap, { backgroundColor: colors.surface, borderColor: colors.border }]}><AppIcon name="search" /><TextInput value={query} onChangeText={setQuery} placeholder="Search tasks" placeholderTextColor={colors.textMuted} style={[styles.search, { color: colors.text }]} /></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{filters.map((item) => <Pressable key={item.label} onPress={() => setFilter(item.label)} accessibilityRole="button" accessibilityState={{ selected: filter === item.label }} style={[styles.chip, { backgroundColor: filter === item.label ? colors.selected : colors.surface, borderColor: filter === item.label ? colors.accent : colors.border }]}><AppIcon name={item.icon} size={17} color={filter === item.label ? colors.accent : colors.textMuted} /><AppText variant="secondary" color={filter === item.label ? colors.accent : colors.textMuted}>{item.label}</AppText></Pressable>)}</ScrollView>
    {visible.length ? visible.map((task) => <Panel key={task.id} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}><Pressable accessibilityRole="button" accessibilityLabel={`Complete ${task.title}`} onPress={() => void complete(task)} style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}><AppIcon name="check" color={colors.accent} size={18} /></Pressable><Pressable onLongPress={()=>Alert.alert("Delete task?","The task will be removed; earned EXP history stays recorded.",[{text:"Cancel",style:"cancel"},{text:"Delete",style:"destructive",onPress:async()=>{await workflowRepository.deleteTask(task.id);await syncReminders();await refresh();}}])} onPress={()=>{setEditing(task);setTitle(task.title);setPriority(task.priority);setDueDate(task.dueDate??"");setReminderTime(task.reminderAt?.match(/(\d{2}:\d{2})(?::\d{2})?$/)?.[1]??"");setProjectId(task.projectId);setCreating(true);}} style={{ flex: 1 }}><AppText weight="600">{task.title}</AppText><AppText variant="label" muted>{task.priority.toUpperCase()}{task.dueDate ? ` · ${task.dueDate}` : " · No due date"}{task.reminderAt ? ` · Reminder ${task.reminderAt.match(/(\d{2}:\d{2})(?::\d{2})?$/)?.[1]??""}` : ""}</AppText></Pressable></Panel>) : <View style={styles.emptyTask}><View style={[styles.emptyIcon, { backgroundColor: colors.surface, borderColor: colors.border }]}><AppIcon name="check" color={colors.accent} size={30} /></View><AppText variant="sectionTitle">{query || filter !== "All" ? "No matching tasks" : "All clear"}</AppText><AppText muted style={styles.centerText}>{query || filter !== "All" ? "Try another search or filter." : "Nothing open. Add a task to plan your next move."}</AppText><ActionButton title="Add a task" icon="plus" onPress={() => {setEditing(null);setTitle("");setDueDate("");setReminderTime("");setProjectId(null);setCreating(true);}} /></View>}
    <SectionHeading title="COMPLETED" detail={`${tasks.filter((task) => task.status === "done").length}`} />
    {tasks.filter((task) => task.status === "done").slice(0, 20).map((task) => <Panel key={`done-${task.id}`} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, opacity: 0.78 }}><Pressable accessibilityRole="button" accessibilityLabel={`Reopen ${task.title}`} onPress={async () => { await workflowRepository.setTaskDone(task.id, false); await syncReminders(); await refresh(); }}><AppIcon name="check" color={colors.success} size={20} /></Pressable><AppText style={{ flex: 1, textDecorationLine: "line-through" }}>{task.title}</AppText></Panel>)}
    <Modal visible={creating} transparent animationType="fade" onRequestClose={() => setCreating(false)}><View style={{ flex: 1, justifyContent: "center", padding: spacing.lg, backgroundColor: colors.overlay }}><Panel style={{ gap: spacing.md }}><AppText variant="sectionTitle">{editing?"Edit task":"New task"}</AppText><TextInput autoFocus value={title} onChangeText={setTitle} placeholder="What needs to get done?" placeholderTextColor={colors.textMuted} style={{ minHeight: 52, borderWidth: 1, borderColor: colors.border, borderRadius: radius.control, paddingHorizontal: spacing.md, color: colors.text }} /><AppText variant="label" muted>PRIORITY · {priority.toUpperCase()}</AppText><View style={{flexDirection:"row",gap:spacing.xs}}>{["low","medium","high","urgent"].map((p)=><ActionButton key={p} title={p} variant={priority===p?"primary":"secondary"} onPress={()=>setPriority(p)} />)}</View><TextInput value={dueDate} onChangeText={setDueDate} placeholder="Due date YYYY-MM-DD (optional)" placeholderTextColor={colors.textMuted} style={{ minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radius.control, paddingHorizontal: spacing.md, color: colors.text }} /><TextInput value={reminderTime} onChangeText={setReminderTime} placeholder="Reminder time HH:mm (optional)" keyboardType="numbers-and-punctuation" placeholderTextColor={colors.textMuted} style={{ minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radius.control, paddingHorizontal: spacing.md, color: colors.text }} /><AppText variant="label" muted>PROJECT</AppText><ScrollView horizontal>{[...projects].map(p=><ActionButton key={p.id} title={p.name} variant={projectId===p.id?"primary":"secondary"} onPress={()=>setProjectId(projectId===p.id?null:p.id)} />)}</ScrollView><View style={{ flexDirection: "row", justifyContent: "flex-end", gap: spacing.sm }}><ActionButton title="Cancel" variant="secondary" onPress={() => {setCreating(false);setEditing(null);}} /><ActionButton title={saving ? "Saving…" : editing?"Save changes":"Add task"} icon="plus" disabled={!title.trim() || saving} onPress={() => void createTask()} /></View></Panel></View></Modal>
  </AppShell>;
}

export function HabitsScreen() {
  const colors=useAppColors();const [habits,setHabits]=useState<Awaited<ReturnType<typeof workflowRepository.listHabits>>>([]);const [checked,setChecked]=useState<Set<string>>(new Set());const [allLogs,setAllLogs]=useState<Awaited<ReturnType<typeof workflowRepository.listAllHabitLogs>>>([]);const [creating,setCreating]=useState(false);const [editingId,setEditingId]=useState<string|null>(null);const [habitName,setHabitName]=useState("");const [reminderTime,setReminderTime]=useState("");const [days,setDays]=useState<number[]>([0,1,2,3,4,5,6]);
  const refresh=useCallback(async()=>{const [h,today,history]=await Promise.all([workflowRepository.listHabits(),workflowRepository.listHabitLogs(getLocalDateKey()),workflowRepository.listAllHabitLogs()]);setHabits(h);setChecked(new Set(today.map(x=>x.habitId)));setAllLogs(history);},[]);useFocusEffect(useCallback(()=>{void refresh().catch(()=>Alert.alert("Could not load habits","Your local habit data could not be read."));},[refresh]));
  const toggle=async(id:string)=>{try{await workflowRepository.checkHabit(id,!checked.has(id));await refresh();}catch{Alert.alert("Could not update habit","Please try again.");}};
  const open=(habit?:typeof habits[number])=>{setEditingId(habit?.id??null);setHabitName(habit?.name??"");setReminderTime(habit?.reminderTime??"");try{setDays(habit?JSON.parse(habit.daysOfWeek):[0,1,2,3,4,5,6]);}catch{setDays([0,1,2,3,4,5,6]);}setCreating(true);};
  const save=async()=>{if(!habitName.trim())return;if(reminderTime.trim()&&!isValidReminderTime(reminderTime.trim())){Alert.alert("Check reminder time","Use a 24-hour time such as 08:30.");return;}try{if(editingId)await workflowRepository.updateHabit(editingId,{name:habitName,description:"",icon:"✓",daysOfWeek:days,reminderTime:reminderTime.trim()||null});else await workflowRepository.createHabit({name:habitName,description:"",icon:"✓",daysOfWeek:days,reminderTime:reminderTime.trim()||null});await syncReminders();setCreating(false);setEditingId(null);await refresh();}catch{Alert.alert("Could not save habit","Please try again.");}};
  const archive=(id:string)=>Alert.alert("Archive habit?","Its completion history will be retained.",[{text:"Cancel",style:"cancel"},{text:"Archive",style:"destructive",onPress:async()=>{await workflowRepository.archiveHabit(id);await syncReminders();await refresh();}}]);
  const top=Math.max(0,...habits.map(h=>getHabitStreak(h,allLogs).current));const best=Math.max(0,...habits.map(h=>getHabitStreak(h,allLogs).longest));
  return <AppShell activeTab="habits" eyebrow={`${checked.size} OF ${habits.length} DONE TODAY`} title="Habits" floatingAction={()=>open()}><Panel><View style={styles.metricRow}>{[[String(checked.size),"Done today"],[String(top),"Top streak"],[String(best),"Best ever"]].map(([v,l])=><View key={l} style={styles.metric}><AppText variant="metric" color={colors.accent}>{v}</AppText><AppText variant="label" muted>{l}</AppText></View>)}</View><View style={styles.legend}><AppText variant="secondary" muted>● Done　◉ Today　○ Missed　· Rest</AppText></View></Panel><SectionHeading title="TODAY" detail={String(habits.length)}/>
  {habits.length?habits.map(h=>{const streak=getHabitStreak(h,allLogs);let schedule:number[]=[];try{schedule=JSON.parse(h.daysOfWeek);}catch{}return <Panel key={h.id} style={{gap:spacing.sm}}><View style={{flexDirection:"row",alignItems:"center",gap:spacing.md}}><View style={{flex:1}}><AppText variant="sectionTitle">{h.icon}　{h.name}</AppText>{h.description?<AppText variant="secondary" muted>{h.description}</AppText>:null}<AppText variant="label" muted>{schedule.map(d=>["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d]).join(" · ")} · 🔥 {streak.current} · Best {streak.longest}{h.reminderTime?` · ${h.reminderTime}`:""}</AppText></View><Pressable accessibilityRole="button" accessibilityState={{checked:checked.has(h.id)}} accessibilityLabel={`${checked.has(h.id)?"Undo":"Check in"} ${h.name}`} onPress={()=>void toggle(h.id)} style={{width:48,height:48,borderRadius:24,borderWidth:1.5,borderColor:colors.accent,backgroundColor:checked.has(h.id)?colors.selected:"transparent",alignItems:"center",justifyContent:"center"}}><AppIcon name="check" color={colors.accent} size={22}/></Pressable></View><View style={{flexDirection:"row",gap:6}}>{Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));const done=allLogs.some(x=>x.habitId===h.id&&x.date===localDayKey(d));return <View key={localDayKey(d)} style={{width:20,height:20,borderRadius:10,backgroundColor:done?colors.accent:colors.surfaceMuted,alignItems:"center",justifyContent:"center"}}><AppText variant="label" color={done?colors.onAccent:colors.textMuted}>{["S","M","T","W","T","F","S"][d.getDay()]}</AppText></View>;})}</View><View style={{flexDirection:"row",gap:spacing.sm}}><ActionButton title="Edit" variant="secondary" onPress={()=>open(h)}/><ActionButton title="Archive" variant="quiet" onPress={()=>archive(h.id)}/></View></Panel>;}) : <Panel><EmptyState title="No habits yet" detail="Add a habit to start building your streak."/></Panel>}
  <Modal visible={creating} transparent animationType="fade" onRequestClose={()=>setCreating(false)}><View style={{flex:1,justifyContent:"center",padding:spacing.lg,backgroundColor:colors.overlay}}><Panel style={{gap:spacing.md}}><AppText variant="sectionTitle">{editingId?"Edit habit":"New habit"}</AppText><TextInput value={habitName} onChangeText={setHabitName} placeholder="Habit name" placeholderTextColor={colors.textMuted} style={[styles.nameInput,{color:colors.text,borderColor:colors.border,backgroundColor:colors.surface}]}/><AppText variant="label" muted>SCHEDULED WEEKDAYS</AppText><View style={{flexDirection:"row",justifyContent:"space-between"}}>{["S","M","T","W","T","F","S"].map((l,i)=><Pressable key={`${l}-${i}`} accessibilityRole="checkbox" accessibilityState={{checked:days.includes(i)}} onPress={()=>setDays(prev=>prev.includes(i)?prev.filter(x=>x!==i):[...prev,i].sort())} style={{width:38,height:38,borderRadius:19,alignItems:"center",justifyContent:"center",backgroundColor:days.includes(i)?colors.selected:colors.surfaceMuted}}><AppText color={days.includes(i)?colors.accent:colors.textMuted}>{l}</AppText></Pressable>)}</View><TextInput value={reminderTime} onChangeText={setReminderTime} placeholder="Reminder time HH:mm (optional)" keyboardType="numbers-and-punctuation" placeholderTextColor={colors.textMuted} style={[styles.nameInput,{color:colors.text,borderColor:colors.border,backgroundColor:colors.surface}]}/><View style={{flexDirection:"row",justifyContent:"flex-end",gap:spacing.sm}}><ActionButton title="Cancel" variant="secondary" onPress={()=>setCreating(false)}/><ActionButton title="Save" icon="plus" disabled={!habitName.trim()||!days.length} onPress={()=>void save()}/></View></Panel></View></Modal></AppShell>;
}
export function CalendarScreen() {
  const [period, setPeriod] = useState<"Week" | "Month">("Week");
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const colors = useAppColors();
  const dates = period === "Week" ? getWeekDates(selectedDate) : getMonthDates(selectedDate);
  const today = new Date();
  const periodLabel = period === "Week"
    ? `${formatShortDate(dates[0])} – ${formatShortDate(dates[6])}`
    : new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric" }).format(selectedDate);
  const movePeriod = (direction: -1 | 1) => {
    const next = new Date(selectedDate);
    if (period === "Week") next.setDate(next.getDate() + direction * 7);
    else { next.setDate(1); next.setMonth(next.getMonth() + direction); }
    setSelectedDate(next);
  };
  return <AppShell activeTab="calendar" eyebrow={periodLabel.toUpperCase()} title={period === "Week" ? "This week" : new Intl.DateTimeFormat(undefined, { month: "short" }).format(selectedDate)} floatingAction="placeholder">
    <View style={[styles.segment, { backgroundColor: colors.surfaceMuted }]}>{(["Week", "Month"] as const).map((value) => <Pressable key={value} onPress={() => setPeriod(value)} style={[styles.segmentOption, period === value && { backgroundColor: colors.surface, borderColor: colors.border }]}><AppText variant="secondary" color={period === value ? colors.text : colors.textMuted}>{value}</AppText></Pressable>)}</View>
    <Panel style={styles.calendarCard}>
      <View style={styles.calendarControls}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous period" onPress={() => movePeriod(-1)} style={[styles.calendarArrow, { backgroundColor: colors.surfaceMuted }]}><AppIcon name="back" /></Pressable>
        <AppText variant="sectionTitle">{periodLabel}</AppText>
        <Pressable accessibilityRole="button" accessibilityLabel="Next period" onPress={() => movePeriod(1)} style={[styles.calendarArrow, { backgroundColor: colors.surfaceMuted }]}><View style={styles.rotateNext}><AppIcon name="back" /></View></Pressable>
      </View>
      <View style={styles.calendarGrid}>
        {["MO", "TU", "WE", "TH", "FR", "SA", "SU"].map((day) => <AppText key={day} variant="label" muted style={styles.calendarCell}>{day}</AppText>)}
        {dates.map((date) => {
          const selected = sameDay(date, selectedDate);
          const inMonth = date.getMonth() === selectedDate.getMonth();
          const current = sameDay(date, today);
          return <Pressable key={date.toISOString()} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(date)} onPress={() => setSelectedDate(date)} style={[styles.calendarCell, styles.calendarDay, selected && { backgroundColor: colors.accent }, !inMonth && period === "Month" && styles.outsideMonth]}>
            <AppText color={selected ? colors.onAccent : inMonth || period === "Week" ? colors.text : colors.textMuted}>{date.getDate()}</AppText>
            {current && !selected ? <View style={[styles.todayDot, { backgroundColor: colors.accent }]} /> : null}
          </Pressable>;
        })}
      </View>
    </Panel>
    <SectionHeading title="HABITS" detail="0" /><Panel><EmptyState title="No scheduled habits" detail="Scheduled habits will appear for the selected date." /></Panel>
  </AppShell>;
}

const moreGroups: Array<{ heading: string; rows: Array<{ icon: IconName; title: string; detail: string; path: string }> }> = [
  { heading: "PLAN & REVIEW", rows: [{ icon: "folder", title: "Projects", detail: "Projects and task progress", path: "/projects" }, { icon: "goal", title: "Goals", detail: "Goals and milestones", path: "/goals" }, { icon: "chart", title: "Analytics", detail: "Weekly and monthly trends", path: "/analytics" }, { icon: "trophy", title: "Progress & achievements", detail: "XP, levels, streaks, badges", path: "/progress" }] },
  { heading: "APP", rows: [{ icon: "settings", title: "Settings & backup", detail: "Name, theme, reminders, backup and restore", path: "/settings" }] }
];

export function MoreScreen() {
  const colors = useAppColors(); const router = useRouter();
  return <AppShell activeTab="more" title="More">
    <Pressable accessibilityRole="button" onPress={() => go(router, "/progress")}><Panel style={styles.profilePanel}><View style={[styles.avatar, { backgroundColor: colors.surfaceMuted }]}><AppText variant="sectionTitle" color={colors.accent}>•</AppText></View><View style={styles.profileCopy}><AppText variant="sectionTitle">Your profile</AppText><AppText variant="secondary" muted>Level and EXP progress</AppText></View><AppIcon name="back" /></Panel><ProgressBar value={0} /></Pressable>
    {moreGroups.map((group) => <View key={group.heading} style={styles.group}><SectionHeading title={group.heading} /><Panel>{group.rows.map((row) => <MenuRow key={row.title} {...row} onPress={() => go(router, row.path)} />)}</Panel></View>)}
    <AppText variant="secondary" muted style={styles.offline}>▣　Fully offline. Your data never leaves this phone.</AppText>
  </AppShell>;
}

function MenuRow({ icon, title, detail, onPress }: { icon: IconName; title: string; detail: string; onPress: () => void }) {
  const colors = useAppColors();
  return <Pressable accessibilityRole="button" onPress={onPress} style={styles.menuRow}><View style={[styles.menuIcon, { backgroundColor: colors.surfaceMuted }]}><AppIcon name={icon} color={colors.accent} size={23} /></View><View style={styles.menuCopy}><AppText>{title}</AppText><AppText variant="secondary" muted>{detail}</AppText></View><AppIcon name="back" /></Pressable>;
}

export function AnalyticsScreen() {
  const colors=useAppColors(); const [period,setPeriod]=useState<"Week"|"Month">("Week"); const [selectedDate,setSelectedDate]=useState(()=>new Date());
  const rangeDates=period==="Week"?getWeekDates(selectedDate):Array.from({length:new Date(selectedDate.getFullYear(),selectedDate.getMonth()+1,0).getDate()},(_,i)=>new Date(selectedDate.getFullYear(),selectedDate.getMonth(),i+1,12));
  const startKey=localDayKey(rangeDates[0]); const endKey=localDayKey(rangeDates[rangeDates.length-1]);
  const [events,setEvents]=useState<Awaited<ReturnType<typeof xpEventRepository.listBetween>>>([]); const [logs,setLogs]=useState<Awaited<ReturnType<typeof workflowRepository.listHabitLogsBetween>>>([]); const [habits,setHabits]=useState<Awaited<ReturnType<typeof workflowRepository.listHabits>>>([]); const [loaded,setLoaded]=useState(false);
  useFocusEffect(useCallback(()=>{let active=true;setLoaded(false);Promise.all([xpEventRepository.listBetween(startKey,endKey),workflowRepository.listHabitLogsBetween(startKey,endKey),workflowRepository.listHabits()]).then(([e,l,h])=>{if(active){setEvents(e);setLogs(l);setHabits(h);setLoaded(true);}}).catch(()=>Alert.alert("Could not load analytics","Stored activity could not be read."));return()=>{active=false;};},[startKey,endKey]));
  const periodLabel=period==="Week"?`${formatShortDate(rangeDates[0])} – ${formatShortDate(rangeDates[6])}`:`${formatShortDate(rangeDates[0])} – ${formatShortDate(rangeDates[rangeDates.length-1])}`;
  const movePeriod=(direction:-1|1)=>{const next=new Date(selectedDate);if(period==="Week")next.setDate(next.getDate()+direction*7);else{next.setDate(1);next.setMonth(next.getMonth()+direction);}setSelectedDate(next);};
  const taskEvents=events.filter(e=>e.type==="task_completed"); const milestoneEvents=events.filter(e=>/milestone/i.test(e.type)); const xp=events.reduce((sum,e)=>sum+e.amount,0);
  const todayKey=localDayKey(new Date()); let denominator=0; let checkedCount=0;
  for(const date of rangeDates){const key=localDayKey(date);if(key>todayKey)continue;for(const habit of habits){let schedule:number[]=[];try{schedule=JSON.parse(habit.daysOfWeek) as number[];}catch{}if(schedule.includes(date.getDay())){denominator++;if(logs.some(l=>l.habitId===habit.id&&l.date===key))checkedCount++;}}}
  const habitRate=denominator?`${Math.round(checkedCount/denominator*100)}%`:"—";
  const daily=rangeDates.map(date=>{const key=localDayKey(date);return {label:new Intl.DateTimeFormat(undefined,{weekday:"narrow"}).format(date),tasks:taskEvents.filter(e=>e.date===key).length,habits:logs.filter(l=>l.date===key).length,xp:events.filter(e=>e.date===key).reduce((sum,e)=>sum+e.amount,0)};});
  const bars=(key:"tasks"|"habits"|"xp",color:string)=><View style={{height:136,flexDirection:"row",alignItems:"flex-end",justifyContent:"space-around",borderBottomWidth:1,borderColor:colors.border,paddingTop:spacing.sm}}>{daily.map((d,i)=>{const max=Math.max(1,...daily.map(item=>item[key]));return <View key={`${key}-${i}`} style={{flex:1,alignItems:"center",justifyContent:"flex-end",height:"100%"}}><View style={{width:period==="Week"?18:8,height:d[key]?Math.max(4,d[key]/max*92):2,backgroundColor:d[key]?color:colors.surfaceMuted,borderRadius:5}}/><AppText variant="label" muted>{d.label}</AppText></View>;})}</View>;
  return <AppShell title="Analytics" back>
    <View style={[styles.segment,{backgroundColor:colors.surfaceMuted}]}>{(["Week","Month"] as const).map(value=><Pressable key={value} accessibilityRole="button" accessibilityState={{selected:period===value}} onPress={()=>setPeriod(value)} style={[styles.segmentOption,period===value&&{backgroundColor:colors.surface,borderColor:colors.border}]}><AppText variant="secondary">{value}</AppText></Pressable>)}</View>
    <PeriodNavigation label={periodLabel} onPrevious={()=>movePeriod(-1)} onNext={()=>movePeriod(1)}/>
    {loaded?<><View style={styles.statGrid}>{[["TASKS DONE",String(taskEvents.length)],["HABIT RATE",habitRate],["XP EARNED",String(xp)],["MILESTONES",String(milestoneEvents.length)]].map(([label,value])=><Panel key={label} style={styles.statCard}><AppText variant="label" muted>{label}</AppText><AppText variant="metric">{value}</AppText></Panel>)}</View>
    {events.length||logs.length?<><Panel><SectionHeading title="Tasks completed" detail={`${taskEvents.length} completion events`}/>{bars("tasks",colors.accent)}</Panel><Panel><SectionHeading title="Habit check-ins" detail={`${checkedCount}/${denominator} scheduled`}/>{bars("habits",colors.success)}</Panel><Panel><SectionHeading title="XP per day" detail={`${xp} EXP in period`}/>{bars("xp","#F97316")}</Panel></>:<Panel><EmptyState title="No activity in this period" detail="Complete tasks and check in habits, and your trends appear here."/></Panel>}</>:<Panel><AppText variant="secondary" muted>Loading recorded activity…</AppText></Panel>}
  </AppShell>;
}
function PeriodNavigation({ label, onPrevious, onNext }: { label: string; onPrevious: () => void; onNext: () => void }) { const colors = useAppColors(); return <View style={styles.period}><Pressable accessibilityRole="button" accessibilityLabel="Previous period" onPress={onPrevious} style={[styles.periodArrow, { backgroundColor: colors.surfaceMuted }]}><AppIcon name="back" /></Pressable><AppText variant="sectionTitle">{label}</AppText><Pressable accessibilityRole="button" accessibilityLabel="Next period" onPress={onNext} style={[styles.periodArrow, { backgroundColor: colors.surfaceMuted }]}><View style={styles.rotateNext}><AppIcon name="back" /></View></Pressable></View>; }
function ChartPlaceholder() { return <View style={[styles.chartPlaceholder, { borderColor: useAppColors().border }]} />; }

export function ProgressScreen() {
  const colors=useAppColors(); const [profile,setProfile]=useState<{name:string;xp:number;level:number}|null>(null); const [events,setEvents]=useState<Awaited<ReturnType<typeof xpEventRepository.listBetween>>>([]);
  useFocusEffect(useCallback(()=>{let active=true;Promise.all([getProfile(),xpEventRepository.listBetween("0000-01-01","9999-12-31")]).then(([p,e])=>{if(active){setProfile(p);setEvents(e.slice(-30).reverse());}}).catch(()=>Alert.alert("Could not load progress","Stored EXP history could not be read."));return()=>{active=false;};},[]));
  const awards:[[string,string],[string,string],[string,string],[string,string],[string,string]]=[["Complete a task","+10 EXP"],["High or urgent task bonus","+5 EXP"],["Check in a habit","+5 EXP"],["Finish a milestone","+20 EXP"],["Achieve a goal","+50 EXP"]];
  return <AppShell title="Progress & Achievements" back><Panel style={styles.centerPanel}><AppText variant="label" muted>LEVEL</AppText><AppText style={styles.levelNumber}>{profile?.level??1}</AppText><AppText variant="sectionTitle">{profile?.xp??0} total EXP</AppText><AppText variant="secondary" muted>Next-level thresholds are not shown until the APK progression curve is verified.</AppText></Panel><Panel><SectionHeading title="HOW XP WORKS" />{awards.map(([label,value])=><View key={label} style={styles.xpRow}><AppText>{label}</AppText><AppText color={colors.success}>{value}</AppText></View>)}</Panel><SectionHeading title="BADGES" /><Panel><EmptyState title="Achievements will appear here" detail="Badge criteria are not confirmed from the reference data yet." /></Panel><SectionHeading title="RECENT XP" />{events.length?<Panel>{events.map((event)=><View key={event.id} style={styles.xpRow}><View style={{flex:1}}><AppText>{event.label||event.type}</AppText><AppText variant="label" muted>{event.date}</AppText></View><AppText color={event.amount>=0?colors.success:colors.danger}>{event.amount>0?"+":""}{event.amount} EXP</AppText></View>)}</Panel>:<Panel><EmptyState title="No XP history yet" detail="Completed activity will be recorded here." /></Panel>}</AppShell>;
}
export function SettingsScreen() {
  const colors = useAppColors(); const { mode, preferenceError, setMode } = useAppTheme();
  const [name, setName] = useState(""); const [savedName, setSavedName] = useState("");
  const [busy, setBusy] = useState(false); const [settingsError, setSettingsError] = useState("");
  const [remindersOn, setRemindersOn] = useState(false); const [reminderPermission, setReminderPermission] = useState(false);
  useFocusEffect(useCallback(() => {
    getProfile().then((profile) => { setName(profile?.name ?? ""); setSavedName(profile?.name ?? ""); })
      .catch((error: unknown) => setSettingsError(error instanceof Error ? error.message : "Could not load your profile."));
    void Promise.all([areRemindersEnabled(), getReminderPermission()]).then(([enabled, permission]) => { setRemindersOn(enabled); setReminderPermission(permission.granted); if (enabled) void syncReminders(); })
      .catch(() => setSettingsError("Could not load reminder settings."));
  }, []));
  const saveName = async () => {
    try { await updateProfileName(name); setSavedName(name.trim()); setSettingsError(""); }
    catch (error) { setSettingsError(error instanceof Error ? error.message : "Could not save your name."); }
  };
  const saveTheme = async (value: "system" | "light" | "dark") => {
    try { await setMode(value); setSettingsError(""); }
    catch (error) { setSettingsError(error instanceof Error ? error.message : "Could not save the appearance setting."); }
  };
  const changeReminderSetting = async (enabled: boolean) => {
    setBusy(true);
    try {
      const accepted = await setRemindersEnabled(enabled);
      if (!accepted) {
        setRemindersOn(false); setReminderPermission(false);
        Alert.alert("Notifications are off", "Allow notifications in system settings to receive task and habit reminders.", [
          { text: "Not now", style: "cancel" },
          { text: "Open settings", onPress: () => { void Linking.openSettings(); } }
        ]);
        return;
      }
      setRemindersOn(enabled); setReminderPermission(true); setSettingsError("");
    } catch (error) { setSettingsError(error instanceof Error ? error.message : "Could not update reminders."); }
    finally { setBusy(false); }
  };
  const exportData = async () => {
    setBusy(true); setSettingsError("");
    try { await exportBackupFile(); }
    catch (error) { setSettingsError(error instanceof Error ? error.message : "Could not export your backup."); }
    finally { setBusy(false); }
  };
  const askToReplace = (counts: ReturnType<typeof getBackupCounts>) => new Promise<boolean>((resolve) => {
    let answered = false;
    const finish = (answer: boolean) => { if (!answered) { answered = true; resolve(answer); } };
    const summary = `${counts.tasks} tasks · ${counts.habits} habits · ${counts.projects} projects · ${counts.goals} goals · ${counts.xp_events} EXP records`;
    Alert.alert("Restore this backup?", `${summary}\n\nThis will replace Hyper Track data currently stored on this phone.`, [
      { text: "Cancel", style: "cancel", onPress: () => finish(false) },
      { text: "Restore", style: "destructive", onPress: () => finish(true) }
    ], { cancelable: true, onDismiss: () => finish(false) });
  });
  const importData = async () => {
    setBusy(true); setSettingsError("");
    try {
      const backup = await chooseBackupFile();
      if (!backup) return;
      if (!(await askToReplace(getBackupCounts(backup)))) return;
      await restoreSelectedBackup(backup);
      await syncReminders();
      setName(backup.data.profile[0].name);
      setSavedName(backup.data.profile[0].name);
      const counts = getBackupCounts(backup);
      Alert.alert("Backup restored", `${counts.tasks} tasks, ${counts.habits} habits and ${counts.xp_events} EXP records restored.`);
    } catch (error) { setSettingsError(error instanceof Error ? error.message : "Could not restore this backup."); }
    finally { setBusy(false); }
  };
  const askToEraseData = () => Alert.alert("Erase all data?", "This permanently removes tasks, habits, projects, goals, milestones, EXP history, and your profile from this phone. Export a backup first if you may want to restore it.", [
    { text: "Cancel", style: "cancel" },
    { text: "Export backup", onPress: () => { void exportData(); } },
    { text: "Erase everything", style: "destructive", onPress: () => { void (async () => {
      setBusy(true); setSettingsError("");
      try {
        await workflowRepository.clearAllData();
        await cancelAllAppReminders();
        await setMode("system");
        setName(""); setSavedName(""); setRemindersOn(false); setReminderPermission(false);
        Alert.alert("Data erased", "Your local Hyper Track data has been cleared.");
      } catch (error) { setSettingsError(error instanceof Error ? error.message : "Could not erase local data."); }
      finally { setBusy(false); }
    })(); } }
  ]);
  return <AppShell title="Settings" back>
    <Panel><AppText variant="sectionTitle">Your name</AppText><TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={colors.textMuted} style={[styles.nameInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]} /><ActionButton title="Save name" variant="secondary" disabled={busy || name.trim() === savedName} onPress={saveName} /></Panel>
    <Panel><AppText variant="sectionTitle">Appearance</AppText><View style={[styles.segment, { backgroundColor: colors.surfaceMuted }]}>{(["system", "light", "dark"] as const).map((value) => <Pressable key={value} onPress={() => { void saveTheme(value); }} style={[styles.segmentOption, mode === value && { backgroundColor: colors.surface, borderColor: colors.border }]}><AppText variant="secondary">{value[0].toUpperCase() + value.slice(1)}</AppText></Pressable>)}</View></Panel>
    <Panel><AppText variant="sectionTitle">Reminders</AppText><AppText variant="secondary" muted>Task and habit notifications stay on this phone.</AppText><View style={styles.toggle}><View style={{flex:1}}><AppText variant="label" muted>{reminderPermission ? "Notifications allowed" : remindersOn ? "Permission needed" : "OFF / ON"}</AppText>{remindersOn && !reminderPermission ? <Pressable onPress={()=>void Linking.openSettings()}><AppText variant="label" color={colors.accent}>Open notification settings</AppText></Pressable> : null}</View><Switch value={remindersOn} disabled={busy} onValueChange={(value)=>void changeReminderSetting(value)} trackColor={{false:colors.border,true:colors.selected}} thumbColor={remindersOn?colors.accent:colors.textMuted} accessibilityLabel="Enable task and habit reminders" /></View></Panel>
    <Panel style={styles.dataPanel}><AppText variant="sectionTitle">Your data</AppText><AppText variant="secondary" muted>Everything is stored only on this phone — no account, no internet. Save a backup file to your phone storage to keep a copy or move to a new phone.</AppText><ActionButton disabled={busy} onPress={exportData} title={busy ? "Preparing backup…" : "Export backup file"} icon="download" /><ActionButton disabled={busy} onPress={importData} title="Restore from backup file" icon="restore" variant="secondary" /><ActionButton disabled={busy} onPress={askToEraseData} title="Erase all data" icon="trash" variant="quiet" />{settingsError || preferenceError ? <AppText variant="secondary" color={colors.danger}>{settingsError || preferenceError}</AppText> : null}</Panel>
    <AppText variant="secondary" muted style={styles.offline}>Hyper Track · Offline edition</AppText>
  </AppShell>;
}

export function ProjectsScreen() {
  const [projects,setProjects]=useState<Awaited<ReturnType<typeof projectRepository.listAll>>>([]);const [counts,setCounts]=useState<Array<{projectId:string|null;total:number;completed:number}>>([]);const [editingId,setEditingId]=useState<string|null>(null);const [creating,setCreating]=useState(false);const [name,setName]=useState("");const [description,setDescription]=useState("");const colors=useAppColors();
  const refresh=useCallback(async()=>{const [p,c]=await Promise.all([projectRepository.listAll(),getTaskCountsByProject()]);setProjects(p);setCounts(c);},[]);useFocusEffect(useCallback(()=>{void refresh().catch(()=>Alert.alert("Could not load projects","Your local project data could not be read."));},[refresh]));
  const open=(project?:typeof projects[number])=>{setEditingId(project?.id??null);setName(project?.name??"");setDescription(project?.description??"");setCreating(true);};
  const save=async()=>{if(!name.trim())return;try{if(editingId)await workflowRepository.updateProject(editingId,name,description);else await workflowRepository.createProject(name,description);setCreating(false);setEditingId(null);await refresh();}catch{Alert.alert("Could not save project","Please try again.");}};
  const remove=(id:string)=>Alert.alert("Delete project?","Assigned tasks and goals will be kept and unassigned.",[{text:"Cancel",style:"cancel"},{text:"Delete",style:"destructive",onPress:async()=>{await workflowRepository.deleteProject(id);await refresh();}}]);
  const active=projects.filter(p=>p.status==="active"),completed=projects.filter(p=>p.status!=="active");
  return <AppShell title="Projects" back floatingAction={()=>open()}><SectionHeading title="ACTIVE PROJECTS" detail={String(active.length)}/>{active.length?active.map(project=>{const c=counts.find(x=>x.projectId===project.id);const total=c?.total??0,done=c?.completed??0;return <Panel key={project.id} style={{gap:spacing.sm}}><AppText variant="sectionTitle">{project.name}</AppText>{project.description?<AppText variant="secondary" muted>{project.description}</AppText>:null}<AppText variant="label" muted>{done} of {total} tasks complete</AppText><ProgressBar value={total?done/total:0}/><View style={{flexDirection:"row",gap:spacing.xs}}><ActionButton title="Edit" variant="secondary" onPress={()=>open(project)}/><ActionButton title="Complete" variant="secondary" onPress={async()=>{await workflowRepository.setProjectStatus(project.id,"completed");await refresh();}}/><ActionButton title="Delete" variant="quiet" onPress={()=>remove(project.id)}/></View></Panel>;}):<EmptyState title="No active projects" detail="Group related tasks into projects to see progress at a glance."/>}
  {completed.length?<><SectionHeading title="COMPLETED" detail={String(completed.length)}/>{completed.map(project=><Panel key={project.id} style={{flexDirection:"row",alignItems:"center",gap:spacing.sm}}><AppText style={{flex:1}}>{project.name}</AppText><ActionButton title="Reactivate" variant="secondary" onPress={async()=>{await workflowRepository.setProjectStatus(project.id,"active");await refresh();}}/><ActionButton title="Delete" variant="quiet" onPress={()=>remove(project.id)}/></Panel>)}</>:null}
  <Modal visible={creating} transparent animationType="fade" onRequestClose={()=>setCreating(false)}><View style={{flex:1,justifyContent:"center",padding:spacing.lg,backgroundColor:colors.overlay}}><Panel style={{gap:spacing.md}}><AppText variant="sectionTitle">{editingId?"Edit project":"New project"}</AppText><TextInput value={name} onChangeText={setName} placeholder="Project name" placeholderTextColor={colors.textMuted} style={[styles.nameInput,{color:colors.text,borderColor:colors.border,backgroundColor:colors.surface}]}/><TextInput value={description} onChangeText={setDescription} placeholder="Description (optional)" placeholderTextColor={colors.textMuted} style={[styles.nameInput,{color:colors.text,borderColor:colors.border,backgroundColor:colors.surface}]}/><View style={{flexDirection:"row",justifyContent:"flex-end",gap:spacing.sm}}><ActionButton title="Cancel" variant="secondary" onPress={()=>setCreating(false)}/><ActionButton title="Save" icon="plus" disabled={!name.trim()} onPress={()=>void save()}/></View></Panel></View></Modal></AppShell>;
}export function GoalsScreen() {
  const colors=useAppColors();const [goals,setGoals]=useState<Awaited<ReturnType<typeof goalRepository.listAll>>>([]);const [milestones,setMilestones]=useState<Record<string,Awaited<ReturnType<typeof goalRepository.listMilestones>>>>({});const [projects,setProjects]=useState<Awaited<ReturnType<typeof projectRepository.listAll>>>([]);const [newFor,setNewFor]=useState<string|null>(null);const [milestoneTitle,setMilestoneTitle]=useState("");const [goalTitle,setGoalTitle]=useState("");const [goalDescription,setGoalDescription]=useState("");const [goalDate,setGoalDate]=useState("");const [goalProject,setGoalProject]=useState<string|null>(null);const [editingId,setEditingId]=useState<string|null>(null);const [creatingGoal,setCreatingGoal]=useState(false);
  const refresh=useCallback(async()=>{const [rows,ps]=await Promise.all([goalRepository.listAll(),projectRepository.listAll()]);setGoals(rows);setProjects(ps);const values=await Promise.all(rows.map(async g=>[g.id,await goalRepository.listMilestones(g.id)] as const));setMilestones(Object.fromEntries(values));},[]);useFocusEffect(useCallback(()=>{void refresh().catch(()=>Alert.alert("Could not load goals","Your local goal data could not be read."));},[refresh]));
  const open=(goal?:typeof goals[number])=>{setEditingId(goal?.id??null);setGoalTitle(goal?.title??"");setGoalDescription(goal?.description??"");setGoalDate(goal?.targetDate??"");setGoalProject(goal?.projectId??null);setCreatingGoal(true);};
  const saveGoal=async()=>{if(!goalTitle.trim())return;const d=goalDate.trim();if(d&&!/^\d{4}-\d{2}-\d{2}$/.test(d)){Alert.alert("Check target date","Use YYYY-MM-DD.");return;}try{if(editingId)await workflowRepository.updateGoal(editingId,{title:goalTitle,description:goalDescription,targetDate:d||null,projectId:goalProject});else await workflowRepository.createGoal({title:goalTitle,description:goalDescription,targetDate:d||null,projectId:goalProject});setCreatingGoal(false);setEditingId(null);await refresh();}catch{Alert.alert("Could not save goal","Please try again.");}};
  const add=async()=>{if(!newFor||!milestoneTitle.trim())return;try{await workflowRepository.addMilestone(newFor,milestoneTitle);setMilestoneTitle("");setNewFor(null);await refresh();}catch{Alert.alert("Could not save milestone","Please try again.");}};
  const remove=(id:string)=>Alert.alert("Delete goal?","Its milestones will be removed. Earned EXP history is preserved.",[{text:"Cancel",style:"cancel"},{text:"Delete",style:"destructive",onPress:async()=>{await workflowRepository.deleteGoal(id);await refresh();}}]);
  const toggle=async(item:Awaited<ReturnType<typeof goalRepository.listMilestones>>[number])=>{try{await workflowRepository.setMilestoneDone(item,item.done!==1);await refresh();}catch{Alert.alert("Could not update milestone","Please try again.");}};
  return <AppShell title="Goals" back floatingAction={()=>open()}><SectionHeading title="LONG-TERM GOALS" detail={String(goals.filter(g=>g.status!=="done").length)}/>{goals.length?goals.map(goal=>{const items=milestones[goal.id]??[];const done=items.filter(m=>m.done===1).length;return <Panel key={goal.id} style={{gap:spacing.sm}}><AppText variant="sectionTitle">{goal.title}</AppText>{goal.description?<AppText variant="secondary" muted>{goal.description}</AppText>:null}<AppText variant="label" muted>{done} of {items.length} milestones{goal.targetDate?` · Due ${goal.targetDate}`:""}{goal.projectId?` · ${projects.find(p=>p.id===goal.projectId)?.name??"Project"}`:""}</AppText><ProgressBar value={items.length?done/items.length:0}/>{items.map((m,index)=><View key={m.id} style={{flexDirection:"row",alignItems:"center",gap:spacing.xs}}><Pressable accessibilityRole="checkbox" accessibilityState={{checked:m.done===1}} onPress={()=>void toggle(m)} style={{flex:1}}><AppText variant="secondary" color={m.done?colors.success:undefined}>{m.done?"✓":"○"}　{m.title}</AppText></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Move milestone up" disabled={index===0} onPress={async()=>{await workflowRepository.moveMilestone(m.id,-1);await refresh();}}><AppText color={colors.textMuted}>↑</AppText></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Move milestone down" disabled={index===items.length-1} onPress={async()=>{await workflowRepository.moveMilestone(m.id,1);await refresh();}}><AppText color={colors.textMuted}>↓</AppText></Pressable></View>)}<View style={{flexDirection:"row",gap:spacing.xs}}><ActionButton title="Add milestone" icon="plus" variant="secondary" onPress={()=>setNewFor(goal.id)}/><ActionButton title={goal.status==="done"?"Reopen":"Complete"} variant="secondary" onPress={async()=>{await workflowRepository.setGoalDone(goal.id,goal.status!=="done",goal.title);await refresh();}}/><ActionButton title="Edit" variant="quiet" onPress={()=>open(goal)}/><ActionButton title="Delete" variant="quiet" onPress={()=>remove(goal.id)}/></View></Panel>;}) : <EmptyState title="No goals yet" detail="Create a goal and break it into milestones."/>}
  <Modal visible={!!newFor} transparent animationType="fade" onRequestClose={()=>setNewFor(null)}><View style={{flex:1,justifyContent:"center",padding:spacing.lg,backgroundColor:colors.overlay}}><Panel style={{gap:spacing.md}}><AppText variant="sectionTitle">New milestone</AppText><TextInput value={milestoneTitle} onChangeText={setMilestoneTitle} placeholder="Milestone title" placeholderTextColor={colors.textMuted} style={[styles.nameInput,{color:colors.text,borderColor:colors.border,backgroundColor:colors.surface}]}/><View style={{flexDirection:"row",justifyContent:"flex-end",gap:spacing.sm}}><ActionButton title="Cancel" variant="secondary" onPress={()=>setNewFor(null)}/><ActionButton title="Add" icon="plus" disabled={!milestoneTitle.trim()} onPress={()=>void add()}/></View></Panel></View></Modal>
  <Modal visible={creatingGoal} transparent animationType="fade" onRequestClose={()=>setCreatingGoal(false)}><View style={{flex:1,justifyContent:"center",padding:spacing.lg,backgroundColor:colors.overlay}}><Panel style={{gap:spacing.md}}><AppText variant="sectionTitle">{editingId?"Edit goal":"New goal"}</AppText><TextInput value={goalTitle} onChangeText={setGoalTitle} placeholder="Goal title" placeholderTextColor={colors.textMuted} style={[styles.nameInput,{color:colors.text,borderColor:colors.border,backgroundColor:colors.surface}]}/><TextInput value={goalDescription} onChangeText={setGoalDescription} placeholder="Description (optional)" placeholderTextColor={colors.textMuted} style={[styles.nameInput,{color:colors.text,borderColor:colors.border,backgroundColor:colors.surface}]}/><TextInput value={goalDate} onChangeText={setGoalDate} placeholder="Target date YYYY-MM-DD" placeholderTextColor={colors.textMuted} style={[styles.nameInput,{color:colors.text,borderColor:colors.border,backgroundColor:colors.surface}]}/><ScrollView horizontal>{projects.map(p=><ActionButton key={p.id} title={p.name} variant={goalProject===p.id?"primary":"secondary"} onPress={()=>setGoalProject(goalProject===p.id?null:p.id)}/>)}</ScrollView><View style={{flexDirection:"row",justifyContent:"flex-end",gap:spacing.sm}}><ActionButton title="Cancel" variant="secondary" onPress={()=>setCreatingGoal(false)}/><ActionButton title="Save" icon="plus" disabled={!goalTitle.trim()} onPress={()=>void saveGoal()}/></View></Panel></View></Modal></AppShell>;
}
const styles = StyleSheet.create({
  streakBadge: { minWidth: 56, height: 40, borderRadius: radius.pill, justifyContent: "center", alignItems: "center", paddingHorizontal: spacing.sm },
  focusPanel: { padding: spacing.xl, gap: spacing.lg, borderRadius: 28 },
  focusTop: { flexDirection: "row", alignItems: "center", gap: spacing.lg, minHeight: 132 },
  todayRing: { width: 124, height: 124, borderWidth: 8, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", gap: 2 },
  focusCopy: { flex: 1, gap: spacing.sm },
  progress: { height: 9 },
  metricRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,.12)", paddingTop: spacing.lg },
  metric: { flex: 1, gap: spacing.xxs },
  legend: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,.08)", paddingTop: spacing.sm },
  searchWrap: { borderWidth: 1, borderRadius: 18, minHeight: 58, paddingHorizontal: spacing.md, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  search: { flex: 1, minHeight: 54, fontSize: 16, paddingVertical: spacing.xs },
  nameInput: { borderWidth: 1, borderRadius: 18, paddingHorizontal: spacing.lg, minHeight: 58, fontSize: 16 },
  chips: { flexDirection: "row", gap: spacing.sm, paddingBottom: spacing.xs },
  chip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, flexDirection: "row", alignItems: "center", gap: spacing.xs },
  emptyTask: { minHeight: 360, justifyContent: "center", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg },
  emptyIcon: { width: 72, height: 72, borderWidth: 1, borderRadius: 20, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
  centerText: { textAlign: "center", maxWidth: 380 },
  segment: { flexDirection: "row", padding: 4, borderRadius: 16, gap: 4 },
  segmentOption: { flex: 1, minHeight: 44, borderRadius: 13, borderWidth: 1, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  calendarCard: { padding: spacing.lg, gap: spacing.lg },
  calendarControls: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  calendarArrow: { width: 42, height: 42, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  calendarGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: spacing.xs },
  calendarCell: { width: "13.5%", minHeight: 36, alignItems: "center", justifyContent: "center" },
  calendarDay: { aspectRatio: 1, minHeight: 42, borderRadius: 16 },
  outsideMonth: { opacity: 0.55 },
  todayDot: { width: 5, height: 5, borderRadius: 3, position: "absolute", bottom: 3 },
  profilePanel: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  avatar: { width: 64, height: 64, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  profileCopy: { flex: 1 },
  group: { gap: spacing.sm, marginTop: spacing.lg },
  menuRow: { minHeight: 78, flexDirection: "row", alignItems: "center", gap: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,.08)", paddingVertical: spacing.sm },
  menuIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  menuCopy: { flex: 1, gap: 2 },
  offline: { textAlign: "center", marginVertical: spacing.xl },
  statGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  statCard: { flexGrow: 1, flexBasis: "46%", minHeight: 116, justifyContent: "space-between" },
  chartPlaceholder: { minHeight: 160, borderBottomWidth: 1, marginTop: spacing.md },
  period: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.md, minHeight: 56 },
  periodArrow: { width: 42, height: 42, borderRadius: radius.pill, alignItems: "center", justifyContent: "center" },
  rotateNext: { transform: [{ rotate: "180deg" }] },
  centerPanel: { alignItems: "center", padding: spacing.xl, gap: spacing.sm },
  levelNumber: { fontSize: 44, fontWeight: "700" },
  xpRow: { minHeight: 40, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  toggle: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: spacing.sm },
  switch: { width: 52, height: 30, borderRadius: radius.pill, justifyContent: "center", padding: 3 },
  knob: { width: 24, height: 24, backgroundColor: "#fff", borderRadius: radius.pill, alignSelf: "flex-end" },
  dataPanel: { gap: spacing.md }
});
