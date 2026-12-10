/**
 * Oʻquvchining sertifikatlar holati.
 *
 * Yozuvlar faqat Supabase'dan olinadi (`fetchMyCertificates`): brauzerda
 * sertifikat yaratish yoki saqlash yoʻq — backend ulanganda roʻyxat boʻsh
 * qoladi va sababi `notice` orqali ochiq aytiladi.
 */
import { create } from 'zustand';
import { fetchMyCertificates, type CertificateFetchReason, type StudentCertificate } from '../lib/certificates';
import { useAuthStore } from './authStore';

export type CertificateStatus = 'idle' | 'loading' | 'ready' | CertificateFetchReason;

export interface CertificateState {
  items: StudentCertificate[];
  status: CertificateStatus;
  notice: string | null;
  loaded: boolean;
  loading: boolean;
  load: (force?: boolean) => Promise<void>;
  dismissNotice: () => void;
}

export const useCertificates = create<CertificateState>((set, get) => ({
  items: [],
  status: 'idle',
  notice: null,
  loaded: false,
  loading: false,

  load: async force => {
    if (get().loading || (get().loaded && !force)) return;
    set({ loading: true });
    const result = await fetchMyCertificates(useAuthStore.getState().user?.id);
    set({
      items: result.items,
      status: result.reason === 'ok' ? 'ready' : result.reason,
      notice: result.notice,
      loaded: true,
      loading: false,
    });
  },

  dismissNotice: () => set({ notice: null }),
}));
