import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { useAuthStore } from './authStore';

export interface DashboardTask {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  done: boolean;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

interface DashboardState {
  tasks: DashboardTask[];
  loading: boolean;
  error: string | null;
  subscribe: () => () => void;
  fetchTasks: () => Promise<void>;
  addTask: (title: string, subject: string) => Promise<void>;
  toggleTask: (id: string, done: boolean) => Promise<void>;
  updateTask: (id: string, patch: Partial<Pick<DashboardTask, 'title' | 'subject' | 'due_date'>>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  tasks: [],
  loading: false,
  error: null,

  fetchTasks: async () => {
    const { user } = useAuthStore.getState();
    if (!user) return;
    set({ loading: true, error: null });
    const { data, error } = await supabase
      .from('dashboard_tasks')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      set({ loading: false, error: error.message });
      return;
    }
    set({ tasks: (data as DashboardTask[]) || [], loading: false });
  },

  addTask: async (title, subject) => {
    const { user } = useAuthStore.getState();
    if (!user) return;
    const { data, error } = await supabase
      .from('dashboard_tasks')
      .insert({ title, subject })
      .select('*')
      .single();
    if (error) {
      set({ error: error.message });
      return;
    }
    set(state => ({ tasks: [data as DashboardTask, ...state.tasks] }));
  },

  toggleTask: async (id, done) => {
    set(state => ({
      tasks: state.tasks.map(t => (t.id === id ? { ...t, done } : t)),
    }));
    const { error } = await supabase
      .from('dashboard_tasks')
      .update({ done })
      .eq('id', id);
    if (error) set({ error: error.message });
  },

  updateTask: async (id, patch) => {
    set(state => ({
      tasks: state.tasks.map(t => (t.id === id ? { ...t, ...patch } : t)),
    }));
    const { error } = await supabase
      .from('dashboard_tasks')
      .update(patch)
      .eq('id', id);
    if (error) set({ error: error.message });
  },

  deleteTask: async (id) => {
    set(state => ({ tasks: state.tasks.filter(t => t.id !== id) }));
    const { error } = await supabase
      .from('dashboard_tasks')
      .delete()
      .eq('id', id);
    if (error) set({ error: error.message });
  },

  /**
   * Realtime kanal EMAS: lokal stack'da (va JWT'da `role: authenticated`
   * bilan) `postgres_changes` umuman uzatilmaydi — ulanish jim o‘ladi va
   * ro‘yxat eskirgan holatda qoladi. Shuning uchun oyna faollashganda
   * serverdan qayta o‘qiladi: ko‘rsatilgan maʼlumot har doim haqiqiy.
   */
  subscribe: () => {
    const refresh = () => {
      if (document.visibilityState === 'visible') void get().fetchTasks();
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  },
}));
