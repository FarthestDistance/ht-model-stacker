import { defineStore } from 'pinia';
import { PermissionEnum, type User } from '@model-stacker/data';
import { clearToken, getToken, request, setToken } from '@/api/client';

export const useSessionStore = defineStore('session', {
  state: () => ({ user: null as User | null, restored: false }),
  actions: {
    async loadProfile() {
      const user = await request<User>('/auth/me');
      const permissions: unknown = JSON.parse(user.permissions);
      if (!Array.isArray(permissions) || !permissions.includes(PermissionEnum.ADMIN)) {
        throw new Error('该账号没有管理后台权限');
      }
      this.user = user;
    },
    async restore() {
      if (this.restored) return;
      this.restored = true;
      if (!getToken()) return;
      try {
        await this.loadProfile();
      } catch {
        this.logout();
      }
    },
    async login(account: string, password: string) {
      const { token } = await request<{ token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ account, password }),
      });
      setToken(token);
      try {
        await this.loadProfile();
      } catch (error) {
        this.logout();
        throw error;
      }
    },
    logout() {
      clearToken();
      this.user = null;
    },
  },
});
