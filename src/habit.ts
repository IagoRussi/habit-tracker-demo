export interface Habit {
  id: string;
  name: string;
  createdAt: Date;
}

export interface HabitCompletion {
  habitId: string;
  date: string; // formato YYYY-MM-DD
}

const habits: Habit[] = [];
const completions: HabitCompletion[] = [];

export function createHabit(name: string): Habit {
  const habit: Habit = {
    id: crypto.randomUUID(),
    name,
    createdAt: new Date(),
  };
  habits.push(habit);
  return habit;
}

export function listHabits(): Habit[] {
  return habits;
}

export function markDone(habitId: string, date: string): HabitCompletion {
  const completion: HabitCompletion = { habitId, date };
  completions.push(completion);
  return completion;
}

export function getCompletions(habitId: string): HabitCompletion[] {
  return completions.filter((c) => c.habitId === habitId);
}
