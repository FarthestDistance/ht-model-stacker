<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useSessionStore } from '@/stores/session';

const route = useRoute();
const router = useRouter();
const session = useSessionStore();
const account = ref('');
const password = ref('');
const pending = ref(false);
const errorMessage = ref('');

async function login() {
  if (pending.value) return;
  pending.value = true;
  errorMessage.value = '';
  try {
    await session.login(account.value.trim(), password.value);
    const redirect = route.query.redirect;
    const target = typeof redirect === 'string' && /^\/(?![\/\\])/.test(redirect)
      ? router.resolve(redirect)
      : null;
    await router.replace(target?.name && target.name !== 'login' ? target.fullPath : '/');
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '登录失败';
  } finally {
    pending.value = false;
  }
}
</script>

<template>
  <main class="login-page">
    <el-card class="login-card">
      <template #header><h1>管理后台登录</h1></template>
      <form @submit.prevent="login">
        <label for="account">账号</label>
        <el-input id="account" v-model="account" autocomplete="username" required />
        <label for="password">密码</label>
        <el-input
          id="password"
          v-model="password"
          type="password"
          autocomplete="current-password"
          required
        />
        <el-alert v-if="errorMessage" :title="errorMessage" type="error" :closable="false" />
        <el-button type="primary" native-type="submit" :loading="pending">登录</el-button>
      </form>
    </el-card>
  </main>
</template>

<style scoped lang="scss">
.login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 16px;

  .login-card {
    width: min(100%, 420px);

    form {
      display: grid;
      gap: 12px;
    }
  }
}
</style>
